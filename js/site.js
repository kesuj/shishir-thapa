(function () {
  'use strict';
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var all = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Arrivals: each block shows its parts once, as soon as the page has been scrolled to it or past it. */
  var blocks = all('.in').concat(all('.bars'));
  function arrive() {
    var line = calm ? Infinity : innerHeight * 0.96;
    blocks = blocks.filter(function (b) {
      if (b.getBoundingClientRect().top > line) return true;
      b.classList.add('on');
      return false;
    });
  }

  /* The hall goes up one frame at a time, then the purlins tie it together. */
  var hall = $('.hall'), job = $('.hall-job'), figure = $('.hall-figure');
  var frames = all('.frame', hall), purlins = $('.purlins', hall), waiting = false;
  function erect() {
    waiting = false;
    if (blocks.length) arrive();
    var vh = innerHeight, b = hall.getBoundingClientRect(), j = job.getBoundingClientRect();
    var pinned = getComputedStyle(figure).position === 'sticky';
    var p = pinned ? (vh * 0.62 - b.top + Math.max(0, -j.top) * 0.9) / (vh * 0.92)
                   : (vh * 0.9 - b.top) / (vh * 0.62);
    if (calm) p = 2;
    var n = Math.floor(p * (frames.length + 1));
    frames.forEach(function (f, i) { f.classList.toggle('up', i < n); });
    purlins.classList.toggle('up', n > frames.length);
  }
  function ask() { if (!waiting) { waiting = true; requestAnimationFrame(erect); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  erect();

  /* Khimti: intake, powerhouse, season. */
  var K = window.KHIMTI, form = $('#bench');
  if (!K || !form) return;
  var S0 = 10, S1 = 52.9, Z0 = 150, Z1 = 2650;             // what the drawing shows: km, m
  var MOUTH = 447.6, DRIEST = 4.312, Q40 = 16.62;          // km2, m3/s, m3/s at the mouth
  var EFF = 0.85, GAP = 0.6;
  var rIn = $('#r-in'), rPh = $('#r-ph');
  var X = function (s) { return (s - S0) / (S1 - S0) * 1000; };
  var Y = function (z) { return 1000 - (z - Z0) / (Z1 - Z0) * 1000; };
  var at = function (arr, s) {
    var i = Math.max(0, Math.min(arr.length - 1.001, s / K.step)), a = Math.floor(i);
    return arr[a] + (arr[a + 1] - arr[a]) * (i - a);
  };
  var num = function (v) { return Math.round(v).toLocaleString('en-GB'); };
  var mega = function (v) { return v < 10 ? v.toFixed(1) : num(v); };
  function place(m, x, y) { m.style.left = x / 10 + '%'; m.style.top = y / 10 + '%'; }

  function draw() {
    var a = +rIn.value, b = +rPh.value, za = at(K.bed, a), zb = at(K.bed, b), H = za - zb;
    var xa = X(a), xb = X(b), d = '';
    for (var s = b; s > a; s -= 0.2) d += 'L' + X(s).toFixed(1) + ' ' + Y(at(K.bed, s)).toFixed(1);
    $('#k-pipe').setAttribute('d', 'M' + xa + ' ' + Y(za) + 'H' + xb + 'V' + Y(zb));
    $('#k-head').setAttribute('d', 'M' + xa + ' ' + Y(za) + 'H' + xb + d + 'Z');
    place($('#m-in'), xa, Y(za)); place($('#m-ph'), xb, Y(zb));
    $('#m-in').classList.toggle('flip', xa > 780);
    $('#m-ph').classList.toggle('flip', xb < 220);
    $('#o-in').textContent = num(za);
    $('#o-ph').textContent = num(zb);

    var pick = $('input[name="season"]:checked', form), ratio = at(K.area, a) / MOUTH;
    var full = Q40 * ratio;
    var q = Math.max(0, Math.min((pick.dataset.q - 0.1 * DRIEST) * ratio, full));
    var mw = 9.81 * EFF * q * H / 1000, max = 9.81 * EFF * full * H / 1000;
    $('#o-mw').textContent = mega(mw);
    $('#o-say').textContent = 'In ' + pick.value + ', ' + q.toFixed(1) + ' m³/s falls ' + num(H) + ' m through the turbines and makes';
    $('#o-full').textContent = q >= full ? 'The plant is running full and the rest of the river goes past.'
                                         : 'Running full, the same plant would make ' + mega(max) + ' MW.';
    rIn.setAttribute('aria-valuetext', a.toFixed(1) + ' km from the source, ' + num(za) + ' m');
    rPh.setAttribute('aria-valuetext', b.toFixed(1) + ' km from the source, ' + num(zb) + ' m');
  }

  rIn.addEventListener('input', function () { if (+rIn.value > +rPh.value - GAP) rIn.value = +rPh.value - GAP; draw(); });
  rPh.addEventListener('input', function () { if (+rPh.value < +rIn.value + GAP) rPh.value = +rIn.value + GAP; draw(); });
  form.addEventListener('change', draw);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  /* Or take hold of the river itself. */
  var box = $('#profile'), held = null;
  function move(e) {
    var r = box.getBoundingClientRect();
    held.value = S0 + (e.clientX - r.left) / r.width * (S1 - S0);
    held.dispatchEvent(new Event('input'));
  }
  box.addEventListener('pointerdown', function (e) {
    var r = box.getBoundingClientRect(), s = S0 + (e.clientX - r.left) / r.width * (S1 - S0);
    held = Math.abs(s - rIn.value) < Math.abs(s - rPh.value) ? rIn : rPh;
    box.setPointerCapture(e.pointerId);
    move(e);
  });
  box.addEventListener('pointermove', function (e) { if (held) move(e); });
  ['pointerup', 'pointercancel'].forEach(function (t) { box.addEventListener(t, function () { held = null; }); });
  draw();
})();
