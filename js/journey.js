/* BEGIN Artesa Qela. */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let trackPath = null;
let trackLength = 0;
let trackSamples = [];
let stationStops = [];
let trainLength = 0;
let trainTarget = 0;
let mobileTrack = false;
let rebuildWaiting = false;

function positionInJourney(element) {
  let top = 0;
  let left = 0;
  let node = element;
  while (node && node.id !== 'journey') {
    top += node.offsetTop;
    left += node.offsetLeft;
    node = node.offsetParent;
  }
  return { top: top, left: left, width: element.offsetWidth, height: element.offsetHeight };
}

function readStations(width) {
  const stations = [];
  $('.station').each(function (index) {
    const card = $(this).find('.station-card')[0] || this;
    const box = positionInJourney(card);
    const side = $(this).attr('data-side');
    let x = width / 2;
    if (mobileTrack) {
      x = index % 2 === 0 ? 20 : 44;
    } else if (side === 'left') {
      x = (box.left + box.width + width) / 2;
    } else if (side === 'right') {
      x = box.left / 2;
    }
    const bottom = side === 'center' ? box.top : box.top + box.height;
    stations.push({ id: this.id, name: $(this).attr('data-name'), x: x, top: box.top, bottom: bottom, middle: (box.top + bottom) / 2 });
  });
  return stations;
}

function buildTrack() {
  const journey = document.getElementById('journey');
  const width = journey.offsetWidth;
  const height = journey.offsetHeight;
  mobileTrack = width < 992;
  $('#track-svg').attr({ width: width, height: height, viewBox: '0 0 ' + width + ' ' + height });
  const stations = readStations(width);
  const bend = mobileTrack ? 8 : 36;
  let d = 'M ' + stations[0].x + ' -500 L ' + stations[0].x + ' ' + stations[0].top;
  stations.forEach(function (station, i) {
    if (i > 0) {
      const previous = stations[i - 1];
      const gap = station.top - previous.bottom;
      d += ' C ' + previous.x + ' ' + (previous.bottom + gap * 0.55) + ' ' + station.x + ' ' + (station.top - gap * 0.55) + ' ' + station.x + ' ' + station.top;
    }
    const length = station.bottom - station.top;
    if (length > 0) {
      d += ' C ' + (station.x + bend) + ' ' + (station.top + length / 3) + ' ' + (station.x - bend) + ' ' + (station.top + length * 2 / 3) + ' ' + station.x + ' ' + station.bottom;
    }
  });
  $('.track-line').attr('d', d);
  trackPath = document.getElementById('track-guide');
  trackLength = trackPath.getTotalLength();
  trackSamples = [];
  for (let l = 0; l < trackLength; l += 4) {
    trackSamples.push({ l: l, y: trackPath.getPointAtLength(l).y });
  }
  trackSamples.push({ l: trackLength, y: trackPath.getPointAtLength(trackLength).y });
  stationStops = stations.map(function (station) {
    return { id: station.id, name: station.name, length: lengthAtY(station.middle) };
  });
}

function lengthAtY(y) {
  let low = 0;
  let high = trackSamples.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (trackSamples[middle].y < y) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return trackSamples[low].l;
}

function currentStation(length) {
  let found = stationStops[0];
  stationStops.forEach(function (stop) {
    if (stop.length <= length + 40) {
      found = stop;
    }
  });
  return found;
}

function findTarget() {
  const scrollTop = $(window).scrollTop();
  const maxScroll = $(document).height() - $(window).height();
  const progress = maxScroll > 0 ? Math.min(scrollTop / maxScroll, 1) : 0;
  const focusY = scrollTop + $(window).height() * (0.35 + 0.5 * progress);
  let length = progress > 0.995 ? trackLength : lengthAtY(focusY);
  if (reduceMotion) {
    length = currentStation(length).length;
  }
  trainTarget = length;
  return progress;
}

function placeTrain() {
  const spacing = mobileTrack ? 44 : 74;
  const scale = mobileTrack ? 0.6 : 1;
  $('.train-unit').each(function (i) {
    const l = Math.max(trainLength - i * spacing, 0);
    const point = trackPath.getPointAtLength(l);
    const before = trackPath.getPointAtLength(Math.max(l - 2, 0));
    const after = trackPath.getPointAtLength(Math.min(l + 2, trackLength));
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
    this.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') rotate(' + angle + ') scale(' + scale + ')');
  });
}

function animateJourney() {
  const progress = findTarget();
  trainLength += (trainTarget - trainLength) * (reduceMotion ? 1 : 0.1);
  placeTrain();
  if (!reduceMotion) {
    moveScenery();
  }
  updateTicket(progress, currentStation(trainLength).name);
  requestAnimationFrame(animateJourney);
}

function scheduleRebuild() {
  if (rebuildWaiting) {
    return;
  }
  rebuildWaiting = true;
  requestAnimationFrame(function () {
    rebuildWaiting = false;
    buildTrack();
  });
}

$(function () {
  buildTrack();
  findTarget();
  trainLength = reduceMotion ? trainTarget : Math.max(trainTarget - 400, 0);
  requestAnimationFrame(animateJourney);

  new ResizeObserver(scheduleRebuild).observe(document.getElementById('journey'));
  $(window).on('load', scheduleRebuild);
});
/* END Artesa Qela. */
