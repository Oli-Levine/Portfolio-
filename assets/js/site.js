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
        // data-progress-start (fraction of the viewport) and data-progress-span
        // (a multiplier on that distance) let an element start later or move slower.
        var startY = vh * (parseFloat(el.getAttribute('data-progress-start')) || 0.8);
        var span = parseFloat(el.getAttribute('data-progress-span')) || 1;
        var p = (startY - r.top) / (Math.max(r.height, vh * 0.5) * span);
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
  /* ---------- Journey (BCL) ----------
     Desktop: steps scroll on the left, the matching panel is shown in one sticky slot.
     Phones: each panel sits under its step and "plays" when it scrolls into view. */
  var journey = document.querySelector('[data-journey]');
  if (journey) {
    var steps = Array.prototype.slice.call(journey.querySelectorAll('[data-step]'));
    var panels = Array.prototype.slice.call(journey.querySelectorAll('[data-panel]'));
    var wide = window.matchMedia('(min-width: 901px)');
    var setActive = function (i) {
      steps.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      panels.forEach(function (p, k) {
        p.classList.toggle('is-active', k === i);
        if (k === i) p.classList.add('played');
      });
    };
    if (!hasIO) {
      panels.forEach(function (p) { p.classList.add('played', 'is-active'); });
    } else {
      setActive(0);
      var stepIO = new IntersectionObserver(function (entries) {
        if (!wide.matches) return;
        entries.forEach(function (e) {
          if (e.isIntersecting) setActive(steps.indexOf(e.target));
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (s) { stepIO.observe(s); });
      var panelIO = new IntersectionObserver(function (entries) {
        if (wide.matches) return;
        entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('played'); });
      }, { rootMargin: '0px 0px -25% 0px' });
      panels.forEach(function (p) { panelIO.observe(p); });
    }
  }

  /* ---------- Viewer ----------
     Links with data-viewer="group" open their image in the <dialog class="viewer">,
     with prev/next through the rest of the group. Without JS they open the image itself. */
  var dlg = document.querySelector('dialog.viewer');
  if (dlg && typeof dlg.showModal === 'function') {
    var vImg = dlg.querySelector('[data-viewer-img]');
    var vCap = dlg.querySelector('[data-viewer-caption]');
    var vCount = dlg.querySelector('[data-viewer-count]');
    var vPrev = dlg.querySelector('[data-viewer-prev]');
    var vNext = dlg.querySelector('[data-viewer-next]');
    var vScroll = dlg.querySelector('[data-viewer-scroll]');
    var group = [], at = 0;
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var buildGroup = function (name) {
      var seen = {}, list = [];
      document.querySelectorAll('[data-viewer="' + name + '"]').forEach(function (a) {
        var href = a.getAttribute('href');
        if (seen[href]) return;
        seen[href] = true;
        var img = a.querySelector('img');
        list.push({ href: href, caption: a.getAttribute('data-caption') || '', alt: (img && img.alt) || a.getAttribute('data-caption') || '' });
      });
      list.sort(function (x, y) { return x.href < y.href ? -1 : x.href > y.href ? 1 : 0; });
      return list;
    };
    var show = function (i) {
      at = Math.max(0, Math.min(group.length - 1, i));
      var item = group[at];
      vImg.src = item.href; vImg.alt = item.alt; vCap.textContent = item.caption;
      vCount.textContent = group.length > 1 ? pad2(at + 1) + ' / ' + pad2(group.length) : '';
      vPrev.hidden = vNext.hidden = group.length < 2;
      vPrev.disabled = at === 0; vNext.disabled = at === group.length - 1;
      vScroll.scrollTop = 0;
      vImg.onload = function () { vImg.classList.toggle('landscape', vImg.naturalWidth > vImg.naturalHeight); };
    };
    document.querySelectorAll('[data-viewer]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        group = buildGroup(a.getAttribute('data-viewer'));
        var href = a.getAttribute('href');
        var idx = 0;
        group.forEach(function (g, k) { if (g.href === href) idx = k; });
        show(idx);
        document.body.classList.add('viewer-open');
        dlg.showModal();
        dlg.querySelector('[data-viewer-close]').focus();
      });
    });
    vPrev.addEventListener('click', function () { show(at - 1); });
    vNext.addEventListener('click', function () { show(at + 1); });
    dlg.querySelector('[data-viewer-close]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () { document.body.classList.remove('viewer-open'); });
    dlg.addEventListener('click', function (e) {
      // click on the dark backdrop (outside the image) closes
      if (e.target === dlg || e.target === vScroll) dlg.close();
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    });
  }

  /* ---------- Contact dropdown in the header ----------
     The header's Contact link opens a small menu of the footer's contact
     links instead of jumping to the bottom of the page. Without JS it stays
     a plain link to the footer. */
  var contactLink = document.querySelector('.site-nav a[href$="#contact"]');
  var footerLinks = document.querySelectorAll('#contact .contact-links a');
  if (contactLink && footerLinks.length) {
    var wrap = document.createElement('div');
    wrap.className = 'nav-contact';
    var cbtn = document.createElement('button');
    cbtn.type = 'button';
    cbtn.className = 'nav-contact-btn';
    cbtn.setAttribute('aria-expanded', 'false');
    cbtn.setAttribute('aria-controls', 'contact-menu');
    cbtn.innerHTML = 'Contact<svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var cmenu = document.createElement('ul');
    cmenu.className = 'contact-menu';
    cmenu.id = 'contact-menu';
    cmenu.hidden = true;
    Array.prototype.forEach.call(footerLinks, function (a) {
      var li = document.createElement('li');
      var item = document.createElement('a');
      item.href = a.getAttribute('href');
      if (a.getAttribute('rel')) item.setAttribute('rel', a.getAttribute('rel'));
      var external = /^https?:/.test(item.getAttribute('href')) || /\.pdf$/i.test(item.getAttribute('href'));
      if (external) { item.target = '_blank'; item.rel = (item.rel ? item.rel + ' ' : '') + 'noopener'; }
      item.innerHTML = '<span>' + a.textContent.trim() + '</span><span class="cm-arr" aria-hidden="true">' + (external ? '↗' : '→') + '</span>';
      li.appendChild(item);
      cmenu.appendChild(li);
    });
    contactLink.parentNode.replaceChild(wrap, contactLink);
    wrap.appendChild(cbtn);
    wrap.appendChild(cmenu);

    var items = Array.prototype.slice.call(cmenu.querySelectorAll('a'));
    var setOpen = function (open, focusFirst) {
      cmenu.hidden = !open;
      cbtn.setAttribute('aria-expanded', String(open));
      wrap.classList.toggle('open', open);
      if (open && focusFirst) items[0].focus();
    };
    cbtn.addEventListener('click', function () { setOpen(cmenu.hidden, false); });
    cbtn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true, true); }
    });
    cmenu.addEventListener('keydown', function (e) {
      var i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      if (e.key === 'Escape') { setOpen(false); cbtn.focus(); }
    });
    items.forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !cmenu.hidden) { setOpen(false); cbtn.focus(); } });
    wrap.addEventListener('focusout', function (e) { if (!wrap.contains(e.relatedTarget)) setOpen(false); });
  }

  /* ---------- Tennis demo on phones ----------
     Swipeable screenshots with dots; tapping them, or the "try the live demo"
     link, opens the live app full screen over the page. */
  var shots = document.querySelector('[data-shots]');
  var dialog = document.getElementById('demo-dialog');
  var phoneMQ = window.matchMedia('(max-width: 760px)');
  if (shots) {
    var dots = Array.prototype.slice.call(document.querySelectorAll('.shot-dots i'));
    var onShots = function () {
      var i = Math.round(shots.scrollLeft / Math.max(1, shots.clientWidth));
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
    };
    shots.addEventListener('scroll', function () { requestAnimationFrame(onShots); }, { passive: true });
  }
  if (dialog && typeof dialog.showModal === 'function') {
    var frame = dialog.querySelector('iframe');
    var demoUrl = (document.querySelector('[data-demo-open]') || {}).href;
    var openDemo = function (e) {
      if (!phoneMQ.matches || !demoUrl) return; // desktop keeps the new-tab link
      if (e) e.preventDefault();
      if (!frame.getAttribute('src')) frame.setAttribute('src', demoUrl);
      dialog.showModal();
      document.documentElement.style.overflow = 'hidden';
    };
    dialog.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
    document.querySelectorAll('[data-demo-open]').forEach(function (a) { a.addEventListener('click', openDemo); });
    if (shots) {
      shots.addEventListener('click', openDemo);
      shots.addEventListener('keydown', function (e) { if (e.key === 'Enter') openDemo(e); });
    }
    dialog.querySelector('[data-demo-close]').addEventListener('click', function () { dialog.close(); });
  }
})();
