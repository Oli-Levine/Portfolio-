/* About page: the retyping question bar and the flickable photo stacks. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Retyping question bar ---------- */
  var bar = document.querySelector('[data-qbar]');
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-question]'));

  if (bar && sections.length) {
    var btn = bar.querySelector('.qbar-btn');
    var menu = bar.querySelector('.qmenu');
    var textEl = bar.querySelector('[data-qbar-text]');
    var steps = Array.prototype.slice.call(bar.querySelectorAll('.qbar-steps i'));
    var links = Array.prototype.slice.call(menu.querySelectorAll('a'));
    var questions = sections.map(function (s) { return s.getAttribute('data-question'); });
    var current = -1;
    var timer = null;

    var retype = function (target) {
      clearTimeout(timer);
      if (reduceMotion) { textEl.textContent = target; return; }
      bar.classList.add('is-typing');
      var erase = function () {
        var t = textEl.textContent;
        // Keep any shared start (e.g. "Wh" in "Who am I?" → "Why start-up?")
        if (t && target.indexOf(t) !== 0) {
          textEl.textContent = t.slice(0, -1);
          timer = setTimeout(erase, 28);
        } else {
          type();
        }
      };
      var type = function () {
        var t = textEl.textContent;
        if (t.length < target.length) {
          textEl.textContent = target.slice(0, t.length + 1);
          timer = setTimeout(type, 55 + Math.random() * 45);
        } else {
          bar.classList.remove('is-typing');
        }
      };
      erase();
    };

    var setCurrent = function (i) {
      if (i === current) return;
      current = i;
      retype(questions[i]);
      steps.forEach(function (el, k) { el.classList.toggle('on', k <= i); });
      btn.setAttribute('aria-label', 'Jump to a question. Current question: ' + questions[i]);
      links.forEach(function (a, k) {
        if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };

    // The section crossing the upper-middle of the screen is the current one.
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) setCurrent(sections.indexOf(e.target));
        });
      }, { rootMargin: '-35% 0px -60% 0px' });
      sections.forEach(function (s) { io.observe(s); });
    }
    setCurrent(0);

    // Menu
    var open = function (yes) {
      btn.setAttribute('aria-expanded', yes ? 'true' : 'false');
      menu.hidden = !yes;
    };
    btn.addEventListener('click', function () {
      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      open(!isOpen);
      if (!isOpen && links[current]) links[current].focus();
    });
    links.forEach(function (a) { a.addEventListener('click', function () { open(false); }); });
    document.addEventListener('click', function (e) { if (!bar.contains(e.target)) open(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); }
    });
    menu.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      var i = links.indexOf(document.activeElement);
      i = (i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[i].focus();
    });
  }

  /* ---------- Photo stacks: tap, click, swipe or press Enter to flick ---------- */
  document.querySelectorAll('[data-stack]').forEach(function (stack) {
    var cards = Array.prototype.slice.call(stack.querySelectorAll('.snap'));
    if (cards.length < 2) return;
    var order = cards.map(function (c, i) { return i; });
    var busy = false;
    var label = stack.closest('.story').querySelector('h3').textContent;

    var hint = document.createElement('span');
    hint.className = 'stack-hint';
    hint.setAttribute('aria-hidden', 'true');
    stack.parentNode.appendChild(hint);

    var paint = function () {
      order.forEach(function (cardIndex, pos) { cards[cardIndex].setAttribute('data-pos', String(pos)); });
      hint.textContent = (window.matchMedia('(hover: hover)').matches ? 'CLICK' : 'TAP') + ' TO FLICK THROUGH · ' + (order[0] + 1) + '/' + cards.length;
      stack.setAttribute('aria-label', label + ': photo ' + (order[0] + 1) + ' of ' + cards.length + '. Press Enter for the next photo.');
    };

    var flick = function () {
      if (busy) return;
      var top = cards[order[0]];
      var next = function () {
        top.classList.remove('fly');
        order.push(order.shift());
        paint();
        busy = false;
      };
      if (reduceMotion) { next(); return; }
      busy = true;
      top.classList.add('fly');
      setTimeout(next, 280);
    };

    stack.setAttribute('role', 'button');
    stack.setAttribute('tabindex', '0');
    paint();

    var startX = null;
    var swiped = false;
    stack.addEventListener('pointerdown', function (e) { startX = e.clientX; swiped = false; });
    stack.addEventListener('pointerup', function (e) {
      if (startX !== null && Math.abs(e.clientX - startX) > 40) { swiped = true; flick(); }
      startX = null;
    });
    stack.addEventListener('click', function () { if (!swiped) flick(); swiped = false; });
    stack.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flick(); }
    });
  });

  /* ---------- Reasoning chain (section 02) ----------
     Words light up one by one as the list scrolls through the viewport; the
     thread on the left follows the current word and each step's dot fills as
     it is reached. Without JS, or with reduced motion, everything shows lit. */
  var chain = document.querySelector('[data-chain]');
  if (chain && !reduceMotion) {
    var fill = document.createElement('span');
    fill.className = 'chain-fill';
    fill.setAttribute('aria-hidden', 'true');
    chain.insertBefore(fill, chain.firstChild);

    // Wrap each word in a span, keeping inline elements (em, .scribble) intact.
    var wrapWords = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span');
            w.className = 'w';
            w.textContent = part;
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          wrapWords(child);
        }
      });
    };
    var items = Array.prototype.slice.call(chain.querySelectorAll('li'));
    items.forEach(function (li) { wrapWords(li.querySelector('p')); });
    var words = Array.prototype.slice.call(chain.querySelectorAll('.w'));
    var scribbles = Array.prototype.slice.call(chain.querySelectorAll('.scribble'));
    chain.classList.add('is-live');

    var lastLit = -1;
    var paint = function () {
      chainTick = false;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var r = chain.getBoundingClientRect();
      // 0 when the list's top reaches 78% of the screen; 1 when its bottom reaches 55%.
      var p = (vh * 0.78 - r.top) / (r.height + vh * 0.23);
      p = Math.max(0, Math.min(1, p));
      var lit = Math.round(p * words.length) - 1;
      if (lit === lastLit) return;
      lastLit = lit;
      words.forEach(function (w, i) { w.classList.toggle('lit', i <= lit); });
      items.forEach(function (li) { li.classList.toggle('on', li.querySelector('.w').classList.contains('lit')); });
      scribbles.forEach(function (sc) {
        var ws = sc.querySelectorAll('.w');
        sc.classList.toggle('drawn', ws[ws.length - 1].classList.contains('lit'));
      });
      var y = 0;
      if (lit >= 0) {
        var wr = words[Math.min(lit, words.length - 1)].getBoundingClientRect();
        y = wr.top + wr.height / 2 - r.top - 14;
        if (lit >= words.length - 1) y = r.height;
      }
      fill.style.setProperty('--fill', Math.max(0, y) + 'px');
    };
    var chainTick = false;
    var onChainScroll = function () {
      if (!chainTick) { chainTick = true; requestAnimationFrame(paint); }
    };
    window.addEventListener('scroll', onChainScroll, { passive: true });
    window.addEventListener('resize', function () { lastLit = -2; onChainScroll(); });
    paint();
  }
})();
