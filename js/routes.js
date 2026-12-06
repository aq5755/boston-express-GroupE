/* BEGIN Orsiola Salihu. */
const MBTA_URL = 'https://api-v3.mbta.com';
const ROUTE_TYPES = { 0: 'Light rail', 1: 'Subway', 2: 'Commuter rail', 3: 'Bus', 4: 'Ferry' };
let allRoutes = [];
let currentRoute = null;
let routeTypeFilter = 'all';

function mbtaGet(path, params) {
  const url = new URL(MBTA_URL + path);
  $.each(params || {}, function (key, value) {
    url.searchParams.set(key, value);
  });
  if (MBTA_API_KEY) {
    url.searchParams.set('api_key', MBTA_API_KEY);
  }
  return fetch(url)
    .then(function (response) {
      if (response.status === 429) {
        throw new Error('The MBTA API limit was reached. Please wait a minute and try again.');
      }
      if (!response.ok) {
        throw new Error('The MBTA API answered with error ' + response.status + '.');
      }
      return response.json();
    })
    .catch(function (error) {
      if (error instanceof TypeError) {
        throw new Error('Network problem: the MBTA API could not be reached. Check your internet connection.');
      }
      throw error;
    });
}

function safe(text) {
  return $('<div>').text(text === null || text === undefined ? '' : text).html();
}

function readable(text) {
  if (!text) {
    return '';
  }
  const words = text.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function formatClock(date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
}

function routeName(route) {
  return route.attributes.short_name || route.attributes.long_name.replace(' Line', '');
}

function routeLabel(route, big) {
  const a = route.attributes;
  return '<span class="route-label' + (big ? ' big' : '') + '" style="background:#' + a.color + ';color:#' + a.text_color + '">' + safe(routeName(route)) + '</span>';
}

function loadingHtml(text) {
  return '<div class="d-flex align-items-center gap-2 text-muted small py-3"><span class="spinner-border spinner-border-sm"></span>' + safe(text) + '</div>';
}

function errorHtml(text, retryId) {
  return '<div class="alert alert-danger d-flex align-items-center gap-2 mb-0"><i class="bi bi-wifi-off"></i><span class="flex-grow-1">' + safe(text) + '</span><button type="button" class="btn btn-sm btn-outline-danger" id="' + retryId + '">Retry</button></div>';
}

function showMessage(text, type) {
  const $message = $('<div class="alert alert-dismissible fade show shadow" role="alert"></div>');
  $message.addClass('alert-' + (type || 'danger')).text(text);
  $message.append('<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>');
  $('#message-area').append($message);
  setTimeout(function () {
    if ($message.parent().length) {
      bootstrap.Alert.getOrCreateInstance($message[0]).close();
    }
  }, 6000);
}

function loadRoutes() {
  $('#route-list').html(loadingHtml('Loading routes…'));
  mbtaGet('/routes', { 'filter[type]': '0,1,2,3', sort: 'sort_order' })
    .then(function (json) {
      allRoutes = json.data;
      renderRoutes();
    })
    .catch(function (error) {
      $('#route-count').text('Routes could not be loaded.');
      $('#route-list').html(errorHtml(error.message, 'retry-routes'));
      showMessage(error.message);
    });
}

function renderRoutes() {
  const search = $('#route-search').val().trim().toLowerCase();
  const list = allRoutes.filter(function (route) {
    const a = route.attributes;
    const typeMatches = routeTypeFilter === 'all' || routeTypeFilter.split(',').indexOf(String(a.type)) !== -1;
    const text = (route.id + ' ' + a.short_name + ' ' + a.long_name).toLowerCase();
    return typeMatches && text.indexOf(search) !== -1;
  });
  $('#route-count').text(list.length + ' of ' + allRoutes.length + ' routes');
  if (list.length === 0) {
    $('#route-list').html('<div class="empty-note">No routes match your search.</div>');
    return;
  }
  const html = list.map(function (route) {
    const a = route.attributes;
    const active = currentRoute && currentRoute.id === route.id ? ' active' : '';
    return '<button type="button" class="list-group-item list-group-item-action route-item d-flex align-items-center gap-3' + active + '" data-id="' + route.id + '">' +
      routeLabel(route) +
      '<span class="flex-grow-1 text-truncate">' + safe(a.long_name || a.short_name) + '</span>' +
      '<small class="text-muted">' + ROUTE_TYPES[a.type] + '</small></button>';
  }).join('');
  $('#route-list').html(html);
}

function selectRoute(id) {
  if (allRoutes.length === 0) {
    showMessage('Routes are still loading. Try again in a moment.', 'warning');
    return false;
  }
  const route = allRoutes.find(function (item) {
    return item.id === id;
  });
  if (!route) {
    showMessage('Route "' + id + '" does not exist in the MBTA network.');
    return false;
  }
  currentRoute = route;
  document.documentElement.style.setProperty('--route-color', '#' + route.attributes.color);
  document.documentElement.style.setProperty('--route-text', '#' + route.attributes.text_color);
  $('.route-item').removeClass('active').filter('[data-id="' + id + '"]').addClass('active');
  renderRouteDetails(route);
  $(document).trigger('routeSelected', [route]);
  return true;
}

function renderRouteDetails(route) {
  const a = route.attributes;
  const names = a.direction_names || [];
  const destinations = a.direction_destinations || [];
  let directions = '';
  names.forEach(function (name, i) {
    if (!name) {
      return;
    }
    directions += '<li><span class="dir-name">' + safe(name) + '</span>' + safe(destinations[1 - i] || 'Start') +
      ' <i class="bi bi-arrow-right"></i> <strong>' + safe(destinations[i]) + '</strong></li>';
  });
  $('#route-details').html(
    '<div class="d-flex align-items-start gap-3">' + routeLabel(route, true) +
    '<div class="flex-grow-1"><h3 class="h5 mb-1">' + safe(a.long_name || a.short_name) + '</h3>' +
    '<p class="small text-muted mb-2">' + ROUTE_TYPES[a.type] + ' · Route ID ' + safe(route.id) + (a.description ? ' · ' + safe(a.description) : '') + '</p>' +
    '<ul class="direction-list">' + directions + '</ul></div>' +
    '<button type="button" class="btn btn-fav fav-route-btn" data-id="' + route.id + '" title="Save route to favorites"><i class="bi bi-star"></i></button></div>'
  ).removeClass('d-none');
}

$(function () {
  $('#api-mode').text(MBTA_API_KEY ? 'API key mode' : 'Open access mode');
  loadRoutes();

  $('#route-type-filter').on('click', 'button', function () {
    routeTypeFilter = $(this).attr('data-type');
    $(this).addClass('active').siblings().removeClass('active');
    renderRoutes();
  });

  $('#route-search').on('input', function () {
    $(this).removeClass('is-invalid');
    renderRoutes();
  });

  $('#route-search-form').on('submit', function (event) {
    event.preventDefault();
    const text = $('#route-search').val().trim().toLowerCase();
    if (!text) {
      return;
    }
    const match = allRoutes.find(function (route) {
      const a = route.attributes;
      return route.id.toLowerCase() === text || (a.short_name || '').toLowerCase() === text ||
        (a.long_name || '').toLowerCase() === text || (a.long_name || '').toLowerCase() === text + ' line';
    });
    if (match) {
      selectRoute(match.id);
    } else {
      $('#route-search').addClass('is-invalid');
      $('#route-search-feedback').text('There is no route called "' + text + '". Try 1, 39, Red or CR-Worcester.');
    }
  });

  $('#route-list').on('click', '.route-item', function () {
    selectRoute($(this).attr('data-id'));
  });

  $('#route-list').on('click', '#retry-routes', loadRoutes);
});
/* END Orsiola Salihu. */
