/* BEGIN Fabian Berisha. */
let transitMap = null;
let stopLayer = null;
let vehicleLayer = null;
let stopMarkers = {};
let vehicleMarkers = {};
let vehicleList = [];
let refreshTimer = null;
let lastTicketText = '';

function initMap() {
  transitMap = L.map('map', { scrollWheelZoom: false }).setView([42.3601, -71.0589], 12);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(transitMap);
  stopLayer = L.layerGroup().addTo(transitMap);
  vehicleLayer = L.layerGroup().addTo(transitMap);
}

function drawStops(stops, route) {
  const color = '#' + route.attributes.color;
  const points = [];
  stopLayer.clearLayers();
  stopMarkers = {};
  stops.forEach(function (stop) {
    const a = stop.attributes;
    if (a.latitude === null || a.longitude === null) {
      return;
    }
    points.push([a.latitude, a.longitude]);
    stopMarkers[stop.id] = L.circleMarker([a.latitude, a.longitude], { radius: 6, color: color, weight: 3, fillColor: '#F5F0E1', fillOpacity: 1 })
      .bindPopup('<strong>' + safe(a.name) + '</strong><br><small>Stop ID ' + safe(stop.id) + '</small>')
      .addTo(stopLayer);
  });
  if (points.length > 0) {
    L.polyline(points, { color: color, weight: 4, opacity: 0.5 }).addTo(stopLayer).bringToBack();
    transitMap.fitBounds(points, { padding: [30, 30] });
  }
}

function loadVehicles() {
  if (!currentRoute) {
    return;
  }
  const route = currentRoute;
  $('#vehicle-status').html('<span class="spinner-border spinner-border-sm"></span> Looking for vehicles…');
  mbtaGet('/vehicles', { 'filter[route]': route.id })
    .then(function (json) {
      if (route !== currentRoute) {
        return;
      }
      vehicleList = json.data;
      drawVehicles(route);
    })
    .catch(function (error) {
      $('#vehicle-status').html('<span class="text-danger"><i class="bi bi-wifi-off"></i> ' + safe(error.message) + '</span>');
      showMessage(error.message);
    });
}

function vehiclePopup(vehicle, route) {
  const a = vehicle.attributes;
  const names = route.attributes.direction_names || [];
  return routeLabel(route) + ' <strong>Vehicle ' + safe(a.label || vehicle.id) + '</strong><br>' +
    'Direction: ' + safe(names[a.direction_id] || a.direction_id) + '<br>' +
    'Status: ' + readable(a.current_status) + '<br>' +
    'Position: ' + a.latitude.toFixed(5) + ', ' + a.longitude.toFixed(5) + '<br>' +
    (a.speed !== null && a.speed !== undefined ? 'Speed: ' + Math.round(a.speed * 2.237) + ' mph<br>' : '') +
    '<small>Updated ' + formatClock(new Date(a.updated_at)) + '</small>';
}

function drawVehicles(route) {
  const filter = $('#vehicle-direction').val();
  const names = route.attributes.direction_names || [];
  const icon = route.attributes.type === 3 ? 'bi-bus-front-fill' : 'bi-train-front-fill';
  const list = vehicleList.filter(function (vehicle) {
    return filter === 'all' || String(vehicle.attributes.direction_id) === filter;
  });
  let rows = '';
  vehicleLayer.clearLayers();
  vehicleMarkers = {};
  list.forEach(function (vehicle) {
    const a = vehicle.attributes;
    const markerIcon = L.divIcon({
      className: 'vehicle-marker',
      html: '<span class="vehicle-pin" style="background:#' + route.attributes.color + ';color:#' + route.attributes.text_color + '"><i class="bi ' + icon + '"></i></span>' +
        '<span class="vehicle-arrow" style="transform:rotate(' + (a.bearing || 0) + 'deg)"></span>',
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });
    vehicleMarkers[vehicle.id] = L.marker([a.latitude, a.longitude], { icon: markerIcon })
      .bindPopup(vehiclePopup(vehicle, route))
      .addTo(vehicleLayer);
    rows += '<tr data-id="' + vehicle.id + '"><td><strong>' + safe(a.label || vehicle.id) + '</strong></td><td>' + safe(names[a.direction_id] || a.direction_id) +
      '</td><td>' + readable(a.current_status) + '</td><td>' + a.latitude.toFixed(4) + '</td><td>' + a.longitude.toFixed(4) + '</td></tr>';
  });
  $('#vehicle-count').text(list.length);
  $('#vehicle-table tbody').html(rows || '<tr><td colspan="5" class="text-center text-muted py-3">No vehicles are in service on this route right now.</td></tr>');
  $('#vehicle-status').text('Updated ' + formatClock(new Date()) + ' (Boston time)');
  $('#window-vehicles').text(list.length);
  $('#window-time').text(formatClock(new Date()));
}

function updateTicket(progress, stationName) {
  const percent = Math.round(progress * 100);
  const text = stationName + percent;
  if (text === lastTicketText) {
    return;
  }
  lastTicketText = text;
  $('#ticket-fill').css('width', percent + '%');
  $('#ticket-percent').text(percent + '%');
  $('#ticket-station').text(stationName);
}

$(document).on('routeSelected', function (event, route) {
  const names = route.attributes.direction_names || [];
  $('#vehicle-direction option[value="0"]').text(names[0] || 'Direction 0');
  $('#vehicle-direction option[value="1"]').text(names[1] || 'Direction 1');
  $('#window-route').html(routeLabel(route) + ' ' + safe(route.attributes.long_name || route.attributes.short_name));
  vehicleLayer.clearLayers();
  loadVehicles();
});

$(document).on('stopsLoaded', function (event, stops, route) {
  drawStops(stops, route);
});

$(document).on('showStopOnMap', function (event, stopId) {
  const marker = stopMarkers[stopId];
  if (!marker) {
    showMessage('This stop has no position on the map.', 'warning');
    return;
  }
  scrollToStation('map-station');
  setTimeout(function () {
    transitMap.flyTo(marker.getLatLng(), 16);
    marker.openPopup();
  }, 700);
});

$(document).on('stationArrived', function (event, stationId) {
  if (stationId === 'map-station') {
    transitMap.invalidateSize();
  }
});

$(function () {
  initMap();

  $('#refresh-vehicles').on('click', loadVehicles);

  $('#vehicle-direction').on('change', function () {
    if (currentRoute) {
      drawVehicles(currentRoute);
    }
  });

  $('#auto-refresh').on('change', function () {
    clearInterval(refreshTimer);
    if (this.checked) {
      refreshTimer = setInterval(loadVehicles, 30000);
      showMessage('Vehicle positions will refresh every 30 seconds.', 'success');
    }
  });

  $('#vehicle-table').on('click', 'tbody tr[data-id]', function () {
    const marker = vehicleMarkers[$(this).attr('data-id')];
    transitMap.flyTo(marker.getLatLng(), 15);
    marker.openPopup();
  });
});
/* END Fabian Berisha. */
