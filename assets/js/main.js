(function () {
  document.documentElement.classList.add('js');

  function qs(sel, root) {
    return (root || document).querySelector(sel);
  }

  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function ensureLink(root, href, text, beforeHref) {
    if (!root) return;
    var exists = qsa('a', root).some(function (a) {
      return a.getAttribute('href') === href;
    });
    if (exists) return;

    var a = document.createElement('a');
    a.setAttribute('href', href);
    a.textContent = text;

    if (beforeHref) {
      var before = qsa('a', root).find(function (el) {
        return el.getAttribute('href') === beforeHref;
      });
      if (before && before.parentNode === root) {
        root.insertBefore(a, before);
        return;
      }
    }

    root.appendChild(a);
  }

  function initDonateLinks() {
    ensureLink(qs('nav.nav'), '/donate/', 'Donate', '/contact/');
    ensureLink(qs('.mobile-links'), '/donate/', 'Donate', '/contact/');
    ensureLink(qs('.footer-links'), '/donate/', 'Donate', '/contact/');
  }

  var mobileToggle = qs('[data-mobile-toggle]');
  var mobileDrawer = qs('[data-mobile-drawer]');
  var mobileClose = qs('[data-mobile-close]');

  function setMobileOpen(open) {
    if (!mobileDrawer) return;
    mobileDrawer.setAttribute('data-open', open ? 'true' : 'false');
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', function () {
      setMobileOpen(true);
    });
  }

  if (mobileClose) {
    mobileClose.addEventListener('click', function () {
      setMobileOpen(false);
    });
  }

  if (mobileDrawer) {
    mobileDrawer.addEventListener('click', function (e) {
      if (e.target === mobileDrawer) setMobileOpen(false);
    });
  }

  qsa('[data-mobile-group]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-target');
      if (!target) return;
      var el = qs('[data-mobile-sub="' + target + '"]');
      if (!el) return;
      var open = el.getAttribute('data-open') === 'true';
      el.setAttribute('data-open', open ? 'false' : 'true');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });

  qsa('[data-dropdown-btn]').forEach(function (btn) {
    var group = btn.closest('[data-nav-group]');
    if (!group) return;

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var open = group.getAttribute('data-open') === 'true';
      qsa('[data-nav-group]').forEach(function (g) {
        g.setAttribute('data-open', 'false');
      });
      group.setAttribute('data-open', open ? 'false' : 'true');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });

  document.addEventListener('click', function (e) {
    var inDropdown = e.target.closest('[data-nav-group]');
    if (inDropdown) return;
    qsa('[data-nav-group]').forEach(function (g) {
      g.setAttribute('data-open', 'false');
    });
    qsa('[data-dropdown-btn]').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setMobileOpen(false);
      qsa('[data-nav-group]').forEach(function (g) {
        g.setAttribute('data-open', 'false');
      });
    }
  });

  function initScrollReveal() {
    var reduceMotion = false;
    try {
      reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      reduceMotion = false;
    }

    var targets = [];

    qsa('main > *').forEach(function (el) {
      targets.push(el);
    });

    qsa('main .page-hero, main .hero, main .content, main .section, main .prose, main .card, main .hero-card').forEach(function (el) {
      targets.push(el);
    });

    var seen = new Set();
    targets = targets.filter(function (el) {
      if (!el || seen.has(el)) return false;
      seen.add(el);
      return true;
    });

    targets.forEach(function (el) {
      el.classList.add('reveal');
    });

    qsa('main .grid').forEach(function (grid) {
      var children = Array.prototype.slice.call(grid.children);
      children.forEach(function (child, idx) {
        if (!child || !child.classList) return;
        if (!child.classList.contains('reveal')) child.classList.add('reveal');
        var delay = Math.min(idx * 70, 420);
        child.style.transitionDelay = delay + 'ms';
      });
    });

    if (reduceMotion) {
      targets.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        });
      },
      { root: null, rootMargin: '0px 0px -12% 0px', threshold: 0.12 }
    );

    targets.forEach(function (el) {
      io.observe(el);
    });
  }

  function initSliders() {
    qsa('[data-slider]').forEach(function (root) {
      var slidesWrap = qs('.hero-slides', root);
      if (!slidesWrap) return;

      var slides = qsa('.hero-slide', root);
      if (!slides.length) return;

      var dotsWrap = qs('[data-dots]', root);
      var prevBtn = qs('[data-prev]', root);
      var nextBtn = qs('[data-next]', root);

      var intervalMs = parseInt(root.getAttribute('data-interval') || '5000', 10);
      if (!intervalMs || intervalMs < 1500) intervalMs = 5000;

      var autoplayAttr = (root.getAttribute('data-autoplay') || '').toLowerCase();
      var autoplay = autoplayAttr === 'true' || autoplayAttr === '1' || autoplayAttr === 'yes';

      var reduceMotion = false;
      try {
        reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch (e) {
        reduceMotion = false;
      }

      var index = 0;
      slides.forEach(function (s, i) {
        if (s.classList.contains('is-active')) index = i;
      });

      var dotButtons = [];
      if (dotsWrap) {
        dotsWrap.innerHTML = '';
        slides.forEach(function (_s, i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'hero-dot' + (i === index ? ' is-active' : '');
          b.setAttribute('aria-label', 'Photo ' + (i + 1));
          b.addEventListener('click', function () {
            goTo(i, true);
          });
          dotsWrap.appendChild(b);
          dotButtons.push(b);
        });
      }

      function setActive(i) {
        slides.forEach(function (s, idx) {
          var active = idx === i;
          s.classList.toggle('is-active', active);
          s.setAttribute('aria-hidden', active ? 'false' : 'true');
        });
        dotButtons.forEach(function (b, idx) {
          b.classList.toggle('is-active', idx === i);
        });
        index = i;
      }

      function goTo(i, userInitiated) {
        if (i < 0) i = slides.length - 1;
        if (i >= slides.length) i = 0;
        setActive(i);
        if (userInitiated) restart();
      }

      function next(userInitiated) {
        goTo(index + 1, userInitiated);
      }

      function prev(userInitiated) {
        goTo(index - 1, userInitiated);
      }

      if (nextBtn) nextBtn.addEventListener('click', function () { next(true); });
      if (prevBtn) prevBtn.addEventListener('click', function () { prev(true); });

      var timer = null;
      var paused = false;

      function stop() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }

      function start() {
        if (!autoplay || reduceMotion) return;
        stop();
        timer = setInterval(function () {
          if (!paused) next(false);
        }, intervalMs);
      }

      function restart() {
        stop();
        start();
      }

      root.addEventListener('mouseenter', function () {
        paused = true;
      });
      root.addEventListener('mouseleave', function () {
        paused = false;
      });
      root.addEventListener('focusin', function () {
        paused = true;
      });
      root.addEventListener('focusout', function () {
        paused = false;
      });

      document.addEventListener('visibilitychange', function () {
        paused = document.hidden;
      });

      setActive(index);
      start();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initDonateLinks();
      initScrollReveal();
      initSliders();
    });
  } else {
    initDonateLinks();
    initScrollReveal();
    initSliders();
  }
})();
