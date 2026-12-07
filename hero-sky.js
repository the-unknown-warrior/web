/*
 * Glazni homepage hero — night sky.
 *   - scatters the app icons at random (fresh layout on every load), balanced
 *     left/right of the title and clear of the title, planets and each other
 *   - lets visitors drag the icons around (mouse or touch)
 *   - fires an occasional shooting star, always top-right → bottom-left
 *
 * To change which icons float, edit ICONS below.
 */
(function () {
  var ICONS = [
    'image/hero-icons/icon-01.webp', 'image/hero-icons/icon-02.webp',
    'image/hero-icons/icon-03.webp', 'image/hero-icons/icon-04.webp',
    'image/hero-icons/icon-05.webp', 'image/hero-icons/icon-06.webp',
    'image/hero-icons/icon-07.webp', 'image/hero-icons/icon-08.webp',
    'image/hero-icons/icon-09.webp', 'image/hero-icons/icon-10.svg',
    'image/hero-icons/icon-11.webp', 'image/hero-icons/icon-12.webp'
  ];

  var hero  = document.querySelector('.hero-sky');
  var field = document.getElementById('hsField');
  var sky   = document.getElementById('hsSky');
  if (!hero || !field || !sky) return;

  // If the page loads already scrolled (refresh / #link), show the top bar straight away.
  var navBar = document.querySelector('.nav');
  if (navBar && window.scrollY > 12) navBar.classList.add('is-scrolled');

  var titleImg = hero.querySelector('.hs-title img');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  // seeded random so one page load is internally consistent; seed differs every load
  var seed = Math.floor(Math.random() * 2147483646) + 1;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // ---------- icon layout ----------
  function layoutIcons() {
    field.textContent = '';
    var hr = hero.getBoundingClientRect();
    var W = hr.width, H = hr.height;
    var small = W < 620;
    var s = small ? 26 : 38;
    var pad = s / 2 + 26;

    // keep-out zones, measured from the real elements: title, planets/sun/stars, scroll cue
    var avoid = [];
    function addRect(el, margin) {
      var r = el.getBoundingClientRect();
      avoid.push({ l: r.left - hr.left - margin, r: r.right - hr.left + margin,
                   t: r.top - hr.top - margin,  b: r.bottom - hr.top + margin });
    }
    if (titleImg) addRect(titleImg, s / 2 + 36);
    sky.querySelectorAll('.hs-planet,.hs-sun,.hs-flare').forEach(function (el) { addRect(el, s * 0.9); });
    var cue = hero.querySelector('.hs-cue');
    if (cue) addRect(cue, s / 2 + 10);
    // the fixed nav bar sits on top of the hero, so keep icons out from under it
    var nav = document.querySelector('.nav');
    if (nav) avoid.push({ l: -1e4, r: 1e4, t: -1e4, b: nav.getBoundingClientRect().bottom - hr.top + s / 2 + 36 });

    var placed = [];
    function ok(x, y) {
      for (var i = 0; i < avoid.length; i++) {
        var a = avoid[i];
        if (x > a.l && x < a.r && y > a.t && y < a.b) return false;
      }
      for (var j = 0; j < placed.length; j++) {
        var dx = placed[j][0] - x, dy = placed[j][1] - y;
        if (dx * dx + dy * dy < (s * 2.1) * (s * 2.1)) return false;
      }
      return true;
    }

    // shuffle which icon goes where
    var list = ICONS.slice();
    for (var q = list.length - 1; q > 0; q--) {
      var r = Math.floor(rnd() * (q + 1)), t = list[q]; list[q] = list[r]; list[r] = t;
    }

    list.forEach(function (src, k) {
      // deal evenly into four quadrants: left/right x top/bottom
      var right = k % 2, low = (k >> 1) % 2, x, y, tries = 0;
      var x0 = right ? W / 2 + 20 : pad, x1 = right ? W - pad : W / 2 - 20;
      var y0 = low ? H / 2 : pad,        y1 = low ? H - pad : H / 2;
      do {
        x = x0 + rnd() * (x1 - x0);
        y = y0 + rnd() * (y1 - y0);
        tries++;
      } while (!ok(x, y) && tries < 400);
      placed.push([x, y]);

      var f = document.createElement('div');
      f.className = 'hs-float';
      f.style.left = (x / W * 100) + '%';
      f.style.top  = (y / H * 100) + '%';
      f.style.marginLeft = f.style.marginTop = (-s / 2) + 'px';
      f.style.setProperty('--s', s + 'px');
      f.style.setProperty('--dx', ((rnd() < .5 ? -1 : 1) * (12 + rnd() * 16)) + 'px');
      f.style.setProperty('--dy', ((rnd() < .5 ? -1 : 1) * (12 + rnd() * 16)) + 'px');
      f.style.setProperty('--r0', (rnd() * 12 - 6) + 'deg');
      f.style.setProperty('--r1', (rnd() * 12 - 6) + 'deg');
      f.style.setProperty('--dur', (5 + rnd() * 5) + 's');
      f.style.setProperty('--delay', (-rnd() * 6) + 's');

      var logo = document.createElement('div');
      logo.className = 'hs-logo';
      var img = document.createElement('img');
      img.alt = ''; img.draggable = false; img.src = src;
      logo.appendChild(img); f.appendChild(logo);
      field.appendChild(f);
      makeDraggable(f);
    });
  }

  // ---------- drag with mouse or touch ----------
  function makeDraggable(f) {
    var sx, sy, ol, ot, on = false;
    f.addEventListener('pointerdown', function (e) {
      on = true; f.setPointerCapture(e.pointerId); f.classList.add('is-drag');
      sx = e.clientX; sy = e.clientY; ol = parseFloat(f.style.left); ot = parseFloat(f.style.top);
      e.preventDefault();
    });
    f.addEventListener('pointermove', function (e) {
      if (!on) return;
      var nl = ol + (e.clientX - sx) / field.clientWidth * 100;
      var nt = ot + (e.clientY - sy) / field.clientHeight * 100;
      f.style.left = Math.max(0, Math.min(100, nl)) + '%';
      f.style.top  = Math.max(0, Math.min(100, nt)) + '%';
    });
    function end(e) {
      if (!on) return;
      on = false; f.classList.remove('is-drag');
      try { f.releasePointerCapture(e.pointerId); } catch (_) { /* already released */ }
    }
    f.addEventListener('pointerup', end);
    f.addEventListener('pointercancel', end);
  }

  // Lay out once the title has its real size (the keep-out zone depends on it).
  if (!titleImg || titleImg.complete) layoutIcons();
  else { titleImg.addEventListener('load', layoutIcons); titleImg.addEventListener('error', layoutIcons); }

  // ---------- shooting stars (top-right → bottom-left, only while the hero is on screen) ----------
  if (reduceMotion) return;
  var heroVisible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { heroVisible = entries[0].isIntersecting; }).observe(hero);
  }
  function shoot() {
    if (heroVisible && !document.hidden) {
      var el = document.createElement('div');
      el.className = 'hs-shoot';
      el.style.left = (45 + Math.random() * 52) + '%';
      el.style.top  = (Math.random() * 38) + '%';
      el.style.setProperty('--a', (138 + Math.random() * 14) + 'deg');
      el.style.setProperty('--dist', (320 + Math.random() * 260) + 'px');
      el.style.setProperty('--d', (0.8 + Math.random() * 0.6) + 's');
      el.addEventListener('animationend', function () { el.remove(); });
      sky.appendChild(el);
    }
    setTimeout(shoot, 2800 + Math.random() * 5200);
  }
  setTimeout(shoot, 1400);
})();
