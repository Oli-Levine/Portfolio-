/* Oli Levine – shared behaviour. No dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('.rev');
  if (!hasIO || reduceMotion.matches) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealIO.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------- "In view" flag (one-shot), for draw-ins etc. ---------- */
  var viewEls = document.querySelectorAll('[data-inview]');
  if (!hasIO || reduceMotion.matches) {
    viewEls.forEach(function (el) { el.classList.add('is-inview'); });
  } else {
    var viewIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview');
          viewIO.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -20% 0px' });
    viewEls.forEach(function (el) { viewIO.observe(el); });
  }

  /* ---------- Count-up numbers ----------
     Markup: <span data-count="60">60</span>. The final number is in the HTML,
     so it reads correctly without JS or with reduced motion. */
  var countEls = document.querySelectorAll('[data-count]');
  function runCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    var duration = 1400;
    var start = null;
    function tick(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
    }
    el.textContent = '0';
    requestAnimationFrame(tick);
  }
  if (hasIO && !reduceMotion.matches) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCount(entry.target);
          countIO.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -15% 0px' });
    countEls.forEach(function (el) { countIO.observe(el); });
  }

  /* ---------- Scroll progress ----------
     Sets --p (0 → 1) on [data-progress] elements as they travel through the
     viewport. Used by the tennis ball timeline and the BCL pipeline card. */
  var progressEls = Array.prototype.slice.call(document.querySelectorAll('[data-progress]'));
  if (progressEls.length && !reduceMotion.matches) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      progressEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        // 0 when the element's top reaches 80% of the viewport; 1 once it has
        // travelled its own height (or half a screen, if it is short) further.
        var startY = vh * 0.8;
        var p = (startY - r.top) / Math.max(r.height, vh * 0.5);
        p = Math.max(0, Math.min(1, p));
        el.style.setProperty('--p', p.toFixed(4));
        var steps = parseInt(el.getAttribute('data-progress'), 10);
        if (steps > 1) {
          // Which step has been reached (1-based), for highlighting.
          el.setAttribute('data-step', String(Math.min(steps, Math.floor(p * (steps - 1) + 0.15) + 1)));
        }
      });
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  } else {
    progressEls.forEach(function (el) {
      el.style.setProperty('--p', '1');
      var steps = el.getAttribute('data-progress');
      if (steps) el.setAttribute('data-step', steps);
    });
  }
  /* ---------- Carousel ----------
     [data-carousel] wraps an .slides scroller (CSS scroll-snap does the work),
     [data-prev]/[data-next] buttons and an <output> counter. */
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.slides');
    var slides = track ? track.children : [];
    var prev = root.querySelector('[data-prev]');
    var next = root.querySelector('[data-next]');
    var out = root.querySelector('output');
    if (!track || !slides.length) return;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var step = function () {
      if (slides.length < 2) return track.clientWidth;
      return slides[1].offsetLeft - slides[0].offsetLeft;
    };
    var index = function () { return Math.round(track.scrollLeft / step()); };
    var sync = function () {
      var maxed = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
      var i = maxed ? slides.length - 1 : Math.min(slides.length - 1, index());
      if (out) out.textContent = pad(i + 1) + ' / ' + pad(slides.length);
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = maxed;
    };
    var go = function (dir) {
      track.scrollTo({ left: (index() + dir) * step(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    };
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    var raf = 0;
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  });
})();
