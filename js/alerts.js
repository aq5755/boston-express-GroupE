/* BEGIN Artesa Qela. */
let alertList = [];
let alertLevel = 'all';

function alertSeverity(alert) {
  const severity = alert.attributes.severity;
  if (severity >= 7) {
    return { key: 'severe', label: 'Severe', color: 'danger', icon: 'bi-exclamation-octagon-fill' };
  }
  if (severity >= 4) {
    return { key: 'moderate', label: 'Moderate', color: 'warning', icon: 'bi-exclamation-triangle-fill' };
  }
  return { key: 'minor', label: 'Minor', color: 'info', icon: 'bi-info-circle-fill' };
}

function loadAlerts(route) {
  const params = { 'filter[datetime]': 'NOW' };
  if (route) {
    params['filter[route]'] = route.id;
    $('#alert-scope').html('Alerts for ' + routeLabel(route) + ' ' + safe(route.attributes.long_name || route.attributes.short_name));
  } else {
    params['filter[route_type]'] = '0,1';
    $('#alert-scope').text('Alerts across the subway network');
  }
  $('#alert-list').html(loadingHtml('Checking for service alerts…'));
  mbtaGet('/alerts', params)
    .then(function (json) {
      alertList = json.data.sort(function (a, b) {
        return b.attributes.severity - a.attributes.severity;
      });
      renderAlerts();
    })
    .catch(function (error) {
      $('#alert-list').html(errorHtml(error.message, 'retry-alerts'));
      showMessage(error.message);
    });
}

function alertCard(alert, index) {
  const a = alert.attributes;
  const level = alertSeverity(alert);
  const id = 'alert-detail-' + index;
  const hasMore = a.description || (a.short_header && a.short_header !== a.header);
  return '<article class="alert-card border-' + level.color + '">' +
    '<div class="d-flex gap-3"><i class="bi ' + level.icon + ' text-' + level.color + ' fs-4"></i><div class="flex-grow-1">' +
    '<div class="d-flex flex-wrap gap-2 mb-2"><span class="badge text-bg-' + level.color + '">' + level.label + '</span>' +
    '<span class="badge text-bg-light border">' + safe(readable(a.effect)) + '</span>' +
    (a.lifecycle ? '<span class="badge text-bg-light border">' + safe(readable(a.lifecycle)) + '</span>' : '') + '</div>' +
    '<p class="mb-1 fw-semibold">' + safe(a.short_header || a.header) + '</p>' +
    (hasMore ? '<button type="button" class="btn btn-link btn-sm p-0" data-bs-toggle="collapse" data-bs-target="#' + id + '">More details</button>' +
      '<div class="collapse" id="' + id + '"><p class="small mt-2 mb-1">' + safe(a.header) + '</p>' +
      (a.description ? '<p class="small mb-1">' + safe(a.description).replace(/\n/g, '<br>') + '</p>' : '') + '</div>' : '') +
    '<small class="text-muted d-block mt-1">Updated ' + formatClock(new Date(a.updated_at)) + '</small></div></div></article>';
}

function renderAlerts() {
  const counts = { all: alertList.length, severe: 0, moderate: 0, minor: 0 };
  alertList.forEach(function (alert) {
    counts[alertSeverity(alert).key] += 1;
  });
  $('#alert-filter button[data-level]').each(function () {
    $(this).find('.count').text(counts[$(this).attr('data-level')]);
  });
  if (alertList.length === 0) {
    $('#alert-list').html('<div class="alert alert-success mb-0"><i class="bi bi-check-circle-fill"></i> Good service: there are no active alerts right now.</div>');
    return;
  }
  const list = alertList.filter(function (alert) {
    return alertLevel === 'all' || alertSeverity(alert).key === alertLevel;
  });
  if (list.length === 0) {
    $('#alert-list').html('<div class="empty-note">No alerts at this level.</div>');
    return;
  }
  $('#alert-list').html('<div class="alert-list-wrap">' + list.map(alertCard).join('') + '</div>');
}

$(document).on('routeSelected', function (event, route) {
  loadAlerts(route);
});

$(function () {
  loadAlerts(null);

  $('#alert-filter').on('click', 'button[data-level]', function () {
    alertLevel = $(this).attr('data-level');
    $(this).addClass('active').siblings().removeClass('active');
    renderAlerts();
  });

  $('#show-network-alerts').on('click', function () {
    loadAlerts(null);
  });

  $('#alert-list').on('click', '#retry-alerts', function () {
    loadAlerts(currentRoute);
  });
});
/* END Artesa Qela. */
