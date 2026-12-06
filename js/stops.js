/* BEGIN Donat Bojaj. */
let currentDirection = 0;
let routeStops = [];
let routePredictions = [];
let stopSort = 'order';

function findIncluded(included, type, id) {
  return included.find(function (item) {
    return item.type === type && item.id === id;
  });
}

function readPrediction(prediction, included) {
  const a = prediction.attributes;
  const links = prediction.relationships;
  const time = a.arrival_time || a.departure_time;
  const stopId = links.stop && links.stop.data ? links.stop.data.id : null;
  const stop = findIncluded(included, 'stop', stopId);
  const parent = stop && stop.relationships && stop.relationships.parent_station ? stop.relationships.parent_station.data : null;
  const scheduleLink = links.schedule ? links.schedule.data : null;
  const schedule = scheduleLink ? findIncluded(included, 'schedule', scheduleLink.id) : null;
  const scheduleTime = schedule ? schedule.attributes.arrival_time || schedule.attributes.departure_time : null;
  return {
    stopId: stopId,
    parentId: parent ? parent.id : stopId,
    direction: a.direction_id,
    time: time ? new Date(time) : null,
    delay: time && scheduleTime ? Math.round((new Date(time) - new Date(scheduleTime)) / 60000) : null,
    status: a.status,
    vehicle: links.vehicle && links.vehicle.data ? links.vehicle.data.id : null
  };
}

function loadStops() {
  const route = currentRoute;
  const direction = currentDirection;
  $('#stop-list').html(loadingHtml('Loading stops…'));
  mbtaGet('/stops', { 'filter[route]': route.id, 'filter[direction_id]': direction })
    .then(function (json) {
      if (route !== currentRoute || direction !== currentDirection) {
        return;
      }
      routeStops = json.data;
      if (routeStops.length === 0) {
        $('#stop-list').html('<div class="alert alert-warning mb-0">No stops were found for this route and direction.</div>');
        return;
      }
      renderStops();
      $(document).trigger('stopsLoaded', [routeStops, route]);
    })
    .catch(function (error) {
      $('#stop-list').html(errorHtml(error.message, 'retry-stops'));
      showMessage(error.message);
    });
}

function loadPredictions() {
  const route = currentRoute;
  $('#prediction-status').html('<span class="spinner-border spinner-border-sm"></span> Checking live arrivals…');
  mbtaGet('/predictions', { 'filter[route]': route.id, include: 'schedule,stop' })
    .then(function (json) {
      if (route !== currentRoute) {
        return;
      }
      const included = json.included || [];
      routePredictions = json.data.map(function (prediction) {
        return readPrediction(prediction, included);
      }).filter(function (prediction) {
        return prediction.time !== null;
      });
      if (routePredictions.length === 0) {
        $('#prediction-status').html('<i class="bi bi-info-circle"></i> No live predictions are available for this route right now.');
      } else {
        $('#prediction-status').html('<i class="bi bi-broadcast"></i> ' + routePredictions.length + ' live predictions · updated ' + formatClock(new Date()));
      }
      renderStops();
    })
    .catch(function (error) {
      $('#prediction-status').html('<span class="text-danger"><i class="bi bi-wifi-off"></i> ' + safe(error.message) + '</span>');
    });
}

function minutesUntil(date) {
  return Math.max(0, Math.round((date - new Date()) / 60000));
}

function nextBadge(item) {
  if (!item.next) {
    return '<span class="badge text-bg-light border">No prediction</span>';
  }
  const minutes = minutesUntil(item.next);
  return '<span class="badge badge-next">' + (minutes === 0 ? 'Now' : minutes + ' min') + '</span>';
}

function delayBadge(delay) {
  if (delay === null) {
    return '';
  }
  if (delay < -1) {
    return '<span class="badge text-bg-info">Early</span>';
  }
  if (delay <= 0) {
    return '<span class="badge text-bg-success">On time</span>';
  }
  if (delay < 5) {
    return '<span class="badge text-bg-warning">+' + delay + ' min</span>';
  }
  return '<span class="badge text-bg-danger">+' + delay + ' min</span>';
}

function stopDetails(item) {
  const a = item.stop.attributes;
  let rows = item.arrivals.slice(0, 4).map(function (arrival) {
    return '<tr><td>' + formatClock(arrival.time) + '</td><td>' + minutesUntil(arrival.time) + ' min</td><td>' +
      (delayBadge(arrival.delay) || safe(arrival.status || 'Scheduled')) + '</td><td>' + safe(arrival.vehicle || '–') + '</td></tr>';
  }).join('');
  if (!rows) {
    rows = '<tr><td colspan="4" class="text-muted">No predictions for this stop right now.</td></tr>';
  }
  return '<table class="table table-sm arrival-table mb-2"><thead><tr><th>Arrives</th><th>In</th><th>Status</th><th>Vehicle</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<div class="stop-facts d-flex flex-wrap gap-3 mb-2">' +
    '<span><i class="bi bi-hash"></i> ' + safe(item.stop.id) + '</span>' +
    (a.municipality ? '<span><i class="bi bi-buildings"></i> ' + safe(a.municipality) + '</span>' : '') +
    '<span><i class="bi bi-person-wheelchair"></i> ' + (a.wheelchair_boarding === 1 ? 'Accessible' : 'Check accessibility') + '</span>' +
    '<span><i class="bi bi-pin-map"></i> ' + Number(a.latitude).toFixed(4) + ', ' + Number(a.longitude).toFixed(4) + '</span></div>' +
    '<button type="button" class="btn btn-sm btn-outline-meadow show-stop-map" data-id="' + item.stop.id + '"><i class="bi bi-geo-alt"></i> Show on map</button>';
}

function renderStops() {
  if (routeStops.length === 0) {
    return;
  }
  const openIds = $('#stop-list .accordion-collapse.show').map(function () {
    return this.id;
  }).get();
  const now = new Date();
  const items = routeStops.map(function (stop, index) {
    const arrivals = routePredictions.filter(function (p) {
      return p.direction === currentDirection && (p.parentId === stop.id || p.stopId === stop.id) && p.time > now - 60000;
    }).sort(function (a, b) {
      return a.time - b.time;
    });
    const delays = arrivals.map(function (p) {
      return p.delay;
    }).filter(function (delay) {
      return delay !== null;
    });
    return { stop: stop, order: index + 1, arrivals: arrivals, next: arrivals.length ? arrivals[0].time : null, delay: delays.length ? Math.max.apply(null, delays) : null };
  });
  if (stopSort === 'arrival') {
    items.sort(function (a, b) {
      const aTime = a.next ? a.next.getTime() : Infinity;
      const bTime = b.next ? b.next.getTime() : Infinity;
      return aTime === bTime ? a.order - b.order : aTime - bTime;
    });
  }
  if (stopSort === 'delay') {
    items.sort(function (a, b) {
      const aDelay = a.delay === null ? -999 : a.delay;
      const bDelay = b.delay === null ? -999 : b.delay;
      return aDelay === bDelay ? a.order - b.order : bDelay - aDelay;
    });
  }
  const html = items.map(function (item) {
    const id = 'stop-' + item.stop.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const open = openIds.indexOf(id) !== -1;
    return '<div class="accordion-item stop-item" data-stop="' + item.stop.id + '">' +
      '<h3 class="accordion-header">' +
      '<button class="accordion-button' + (open ? '' : ' collapsed') + '" type="button" data-bs-toggle="collapse" data-bs-target="#' + id + '">' +
      '<span class="stop-order">' + item.order + '</span><span class="flex-grow-1">' + safe(item.stop.attributes.name) + '</span>' +
      nextBadge(item) + delayBadge(item.delay) + '</button>' +
      '<button type="button" class="btn btn-fav fav-stop-btn" data-id="' + item.stop.id + '" data-name="' + safe(item.stop.attributes.name) + '" title="Save stop to favorites"><i class="bi bi-star"></i></button>' +
      '</h3><div id="' + id + '" class="accordion-collapse collapse' + (open ? ' show' : '') + '"><div class="accordion-body">' + stopDetails(item) + '</div></div></div>';
  }).join('');
  $('#stop-list').html(html);
  $(document).trigger('stopsRendered');
}

$(document).on('routeSelected', function (event, route) {
  const names = route.attributes.direction_names || [];
  const destinations = route.attributes.direction_destinations || [];
  currentDirection = 0;
  routeStops = [];
  routePredictions = [];
  $('#direction-filter button').each(function (i) {
    $(this).html('<span class="d-block fw-bold">' + safe(names[i] || 'Direction ' + i) + '</span><small>to ' + safe(destinations[i] || '') + '</small>');
    $(this).toggleClass('active', i === 0);
  });
  $('#stops-empty').addClass('d-none');
  $('#stops-tools').removeClass('d-none');
  loadStops();
  loadPredictions();
});

$(function () {
  $('#direction-filter').on('click', 'button', function () {
    if (!currentRoute) {
      return;
    }
    currentDirection = Number($(this).attr('data-direction'));
    $(this).addClass('active').siblings().removeClass('active');
    loadStops();
  });

  $('#stop-sort').on('change', function () {
    stopSort = $(this).val();
    renderStops();
  });

  $('#refresh-predictions').on('click', function () {
    if (currentRoute) {
      loadPredictions();
    }
  });

  $('#stop-list').on('click', '#retry-stops', loadStops);

  $('#stop-list').on('click', '.show-stop-map', function () {
    $(document).trigger('showStopOnMap', [$(this).attr('data-id')]);
  });
});
/* END Donat Bojaj. */
