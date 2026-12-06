/* BEGIN Abdelaziz Dabab. */
const FAVORITES_KEY = 'bostonExpressFavorites';
let pendingStop = null;

function getFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    return saved && saved.routes && saved.stops ? saved : { routes: [], stops: [] };
  } catch (error) {
    return { routes: [], stops: [] };
  }
}

function saveFavorites(favorites) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  renderFavorites();
  refreshStars();
}

function setStar($button, on) {
  $button.toggleClass('active', on).find('i').attr('class', on ? 'bi bi-star-fill' : 'bi bi-star');
}

function refreshStars() {
  const favorites = getFavorites();
  $('.fav-route-btn').each(function () {
    const id = $(this).attr('data-id');
    setStar($(this), favorites.routes.some(function (route) {
      return route.id === id;
    }));
  });
  $('.fav-stop-btn').each(function () {
    const id = $(this).attr('data-id');
    setStar($(this), favorites.stops.some(function (stop) {
      return stop.id === id && currentRoute && stop.routeId === currentRoute.id;
    }));
  });
  $('#fav-count').text(favorites.routes.length + favorites.stops.length);
}

function renderFavorites() {
  const favorites = getFavorites();
  const routes = favorites.routes.map(function (route, index) {
    return '<div class="list-group-item d-flex align-items-center gap-2">' +
      '<span class="route-label" style="background:#' + route.color + ';color:#' + route.textColor + '">' + safe(route.label) + '</span>' +
      '<span class="flex-grow-1 small text-truncate">' + safe(route.name) + '</span>' +
      '<button type="button" class="btn btn-sm btn-meadow go-fav-route" data-id="' + route.id + '">Ride</button>' +
      '<button type="button" class="btn btn-sm btn-link text-danger remove-fav" data-list="routes" data-index="' + index + '" title="Remove"><i class="bi bi-x-lg"></i></button></div>';
  }).join('');
  const stops = favorites.stops.map(function (stop, index) {
    return '<div class="list-group-item d-flex align-items-center gap-2">' +
      '<i class="bi bi-geo-alt-fill text-success"></i><span class="flex-grow-1 small"><strong>' + safe(stop.name) + '</strong><br>' +
      '<span class="text-muted">Route ' + safe(stop.routeLabel) + ' · ' + safe(stop.directionName) + '</span></span>' +
      '<button type="button" class="btn btn-sm btn-meadow go-fav-stop" data-index="' + index + '">Open</button>' +
      '<button type="button" class="btn btn-sm btn-link text-danger remove-fav" data-list="stops" data-index="' + index + '" title="Remove"><i class="bi bi-x-lg"></i></button></div>';
  }).join('');
  $('#fav-routes').html(routes || '<div class="list-group-item empty">No favorite routes yet.</div>');
  $('#fav-stops').html(stops || '<div class="list-group-item empty">No favorite stops yet.</div>');
}

function openPendingStop() {
  if (!pendingStop || pendingStop.direction !== currentDirection) {
    return;
  }
  const $item = $('.stop-item[data-stop="' + pendingStop.id + '"]');
  pendingStop = null;
  if ($item.length === 0) {
    showMessage('That stop is not on the current list.', 'warning');
    return;
  }
  bootstrap.Collapse.getOrCreateInstance($item.find('.accordion-collapse')[0]).show();
  scrollToStation('stops');
}

$(document).on('click', '.fav-route-btn', function () {
  const id = $(this).attr('data-id');
  const favorites = getFavorites();
  const index = favorites.routes.findIndex(function (route) {
    return route.id === id;
  });
  if (index === -1) {
    const route = allRoutes.find(function (item) {
      return item.id === id;
    });
    favorites.routes.push({ id: id, label: routeName(route), name: route.attributes.long_name, color: route.attributes.color, textColor: route.attributes.text_color });
    showMessage('Route saved to your favorites.', 'success');
  } else {
    favorites.routes.splice(index, 1);
  }
  saveFavorites(favorites);
});

$(document).on('click', '.fav-stop-btn', function () {
  const id = $(this).attr('data-id');
  const favorites = getFavorites();
  const index = favorites.stops.findIndex(function (stop) {
    return stop.id === id && stop.routeId === currentRoute.id;
  });
  if (index === -1) {
    const names = currentRoute.attributes.direction_names || [];
    favorites.stops.push({ id: id, name: $(this).attr('data-name'), routeId: currentRoute.id, routeLabel: routeName(currentRoute), direction: currentDirection, directionName: names[currentDirection] || '' });
    showMessage('Stop saved to your favorites.', 'success');
  } else {
    favorites.stops.splice(index, 1);
  }
  saveFavorites(favorites);
});

$(document).on('routeSelected stopsRendered', refreshStars);
$(document).on('stopsRendered', openPendingStop);

$(function () {
  renderFavorites();
  refreshStars();

  $('#favorites').on('click', '.go-fav-route', function () {
    if (selectRoute($(this).attr('data-id'))) {
      scrollToStation('routes');
    }
  });

  $('#favorites').on('click', '.go-fav-stop', function () {
    const stop = getFavorites().stops[Number($(this).attr('data-index'))];
    if (!selectRoute(stop.routeId)) {
      return;
    }
    pendingStop = { id: stop.id, direction: stop.direction };
    if (stop.direction !== 0) {
      $('#direction-filter button[data-direction="' + stop.direction + '"]').trigger('click');
    }
  });

  $('#favorites').on('click', '.remove-fav', function () {
    const favorites = getFavorites();
    favorites[$(this).attr('data-list')].splice(Number($(this).attr('data-index')), 1);
    saveFavorites(favorites);
  });
});
/* END Abdelaziz Dabab. */
