/* BEGIN Abdelaziz Dabab. */
function moveScenery() {
  const scrollTop = $(window).scrollTop();
  $('.parallax').each(function () {
    this.style.transform = 'translateY(' + scrollTop * Number($(this).attr('data-speed')) + 'px)';
  });
}

function scrollToStation(id) {
  const $station = $('#' + id);
  const $card = $station.find('.station-card').length ? $station.find('.station-card') : $station;
  const cardTop = $card.offset().top;
  const cardHeight = $card.outerHeight();
  const windowHeight = $(window).height();
  const top = cardHeight > windowHeight - 140 ? cardTop - 90 : cardTop + cardHeight / 2 - windowHeight / 2;
  window.scrollTo({ top: Math.max(top, 0), behavior: reduceMotion ? 'auto' : 'smooth' });
}

function puffSteam() {
  if (reduceMotion) {
    return;
  }
  const locomotive = document.getElementById('unit-0');
  for (let i = 0; i < 3; i++) {
    const puff = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    puff.setAttribute('cx', 10 - i * 6);
    puff.setAttribute('cy', 0);
    puff.setAttribute('r', 6 + i * 2);
    puff.setAttribute('class', 'steam');
    puff.style.animationDelay = i * 0.15 + 's';
    locomotive.appendChild(puff);
    setTimeout(function () {
      puff.remove();
    }, 1600);
  }
}

$(function () {
  const stationWatcher = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        $(entry.target).addClass('arrived');
        $(document).trigger('stationArrived', [$(entry.target).closest('.station').attr('id')]);
      }
    });
  }, { threshold: 0.12 });
  $('.reveal').each(function () {
    stationWatcher.observe(this);
  });

  $(document).on('click', '[data-go]', function (event) {
    event.preventDefault();
    scrollToStation($(this).attr('data-go'));
    const menu = document.getElementById('main-nav');
    if (menu.classList.contains('show')) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }
  });

  $('.station-card').on('click', function (event) {
    if ($(event.target).closest('a, button, input, select, label, table, form, .leaflet-container, .accordion, .list-group, .alert-card, .route-details').length) {
      return;
    }
    scrollToStation($(this).closest('.station').attr('id'));
  });

  $('#train').on('mouseenter', puffSteam);
});
/* END Abdelaziz Dabab. */
