/* Boot splash dismissal + cross-subdomain transition overlay (Option B, CSP-safe) */
(function () {
  var root = document.documentElement;
  var HOSTS = { 'bitqoin.cc': 1, 'explorer.bitqoin.cc': 1, 'wallet.bitqoin.cc': 1 };
  var PHRASES = [
    'QUANTUM LEAP\u2026',
    'POST-QUANTUM\u2026',
    'FUTURE-PROOF\u2026',
    'QUANTUM SHIELD\u2026',
    'BACK TO THE FUTURE\u2026'
  ];
  var STORAGE_KEY = 'btq_last_phrase_idx';
  var FX_DELAY_MS = 0;
  var CHAR_MS = 25;
  var SAFETY_MS = 4000;
  var overlay = null;
  var ghostEl = null;
  var liveEl = null;
  var timer = null;
  var fxTimer = null;
  var typeTimer = null;

  function clearTimers() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (fxTimer) { clearTimeout(fxTimer); fxTimer = null; }
    if (typeTimer) { clearTimeout(typeTimer); typeTimer = null; }
  }

  function ensureOverlay() {
    if (overlay && overlay.parentNode) return overlay;
    if (!document.body) return null;
    var existing = document.getElementById('btq-app-transition');
    if (existing) {
      overlay = existing;
      ghostEl = existing.querySelector('.btq-type-ghost-text');
      liveEl = existing.querySelector('.btq-type-live-text');
      root.classList.add('btq-ov-mounted');
      return overlay;
    }

    var ov = document.createElement('div');
    ov.id = 'btq-app-transition';
    ov.setAttribute('aria-hidden', 'true');

    var auraWrap = document.createElement('div');
    auraWrap.className = 'btq-aura-wrap';
    auraWrap.setAttribute('aria-hidden', 'true');
    var aura = document.createElement('div');
    aura.className = 'btq-aura';
    auraWrap.appendChild(aura);

    var img = document.createElement('img');
    img.src = '/logo.png?v=3';
    img.className = 'btq-boot-mark';
    img.alt = 'Bitqoin';
    img.decoding = 'async';

    var box = document.createElement('div');
    box.className = 'btq-type-box';
    box.setAttribute('aria-hidden', 'true');

    var ghost = document.createElement('span');
    ghost.className = 'btq-type-ghost';
    ghostEl = document.createElement('span');
    ghostEl.className = 'btq-type-ghost-text';
    var ghostCur = document.createElement('span');
    ghostCur.className = 'btq-cursor';
    ghost.appendChild(ghostEl);
    ghost.appendChild(ghostCur);

    var live = document.createElement('span');
    live.className = 'btq-type-live';
    liveEl = document.createElement('span');
    liveEl.className = 'btq-type-live-text';
    var liveCur = document.createElement('span');
    liveCur.className = 'btq-cursor';
    live.appendChild(liveEl);
    live.appendChild(liveCur);

    box.appendChild(ghost);
    box.appendChild(live);

    ov.appendChild(auraWrap);
    ov.appendChild(img);
    ov.appendChild(box);
    document.body.appendChild(ov);

    overlay = ov;
    root.classList.add('btq-ov-mounted');
    return overlay;
  }

  function pickPhrase() {
    var last = -1;
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null) last = parseInt(raw, 10);
    } catch (_) {}
    var idx = Math.floor(Math.random() * PHRASES.length);
    if (PHRASES.length > 1 && idx === last) {
      idx = (idx + 1 + Math.floor(Math.random() * (PHRASES.length - 1))) % PHRASES.length;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, String(idx));
    } catch (_) {}
    return PHRASES[idx];
  }

  function runTyping(phrase) {
    if (!liveEl) return;
    var reduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      liveEl.textContent = phrase;
      return;
    }
    var i = 0;
    function step() {
      if (i < phrase.length) {
        i++;
        liveEl.textContent = phrase.slice(0, i);
        if (i < phrase.length) {
          typeTimer = window.setTimeout(step, CHAR_MS);
        } else {
          typeTimer = null;
        }
      }
    }
    step();
  }

  function hide() {
    clearTimers();
    root.classList.add('btq-ready');
    var ov = overlay || document.getElementById('btq-app-transition');
    if (ov) {
      ov.classList.remove('is-active');
      ov.setAttribute('aria-hidden', 'true');
    }
  }

  function show() {
    clearTimers();
    var ov = ensureOverlay();
    if (!ov) {
      root.classList.remove('btq-ready');
      timer = window.setTimeout(hide, SAFETY_MS);
      return;
    }
    var phrase = pickPhrase();
    if (ghostEl) ghostEl.textContent = phrase;
    if (liveEl) liveEl.textContent = '';
    ov.classList.remove('fx-on');
    ov.classList.add('is-active');
    ov.setAttribute('aria-hidden', 'false');
    void ov.offsetWidth;
    if (FX_DELAY_MS > 0) {
      fxTimer = window.setTimeout(function () {
        fxTimer = null;
        ov.classList.add('fx-on');
        runTyping(phrase);
      }, FX_DELAY_MS);
    } else {
      ov.classList.add('fx-on');
      runTyping(phrase);
    }
    timer = window.setTimeout(hide, SAFETY_MS);
  }

  function mountColdBoot() {
    if (root.classList.contains('btq-ready')) return;
    var ov = ensureOverlay();
    if (!ov || root.classList.contains('btq-ready')) return;
    show();
  }

  function dismissWhenReady() {
    requestAnimationFrame(function () {
      requestAnimationFrame(hide);
    });
  }

  if (document.body) {
    mountColdBoot();
  } else {
    document.addEventListener('DOMContentLoaded', mountColdBoot, { once: true });
  }

  if (document.readyState === 'complete') {
    dismissWhenReady();
  } else {
    window.addEventListener('load', dismissWhenReady, { once: true });
    timer = window.setTimeout(hide, SAFETY_MS);
  }

  window.addEventListener('pageshow', hide);
  window.addEventListener('pagehide', hide);

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download')) return;
    var tg = (a.getAttribute('target') || '').trim().toLowerCase();
    if (tg && tg !== '_self') return;
    var rh = (a.getAttribute('href') || '').trim();
    if (!rh || rh[0] === '#' || /^(mailto|tel|javascript):/i.test(rh)) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (_) { return; }
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !HOSTS[u.hostname.toLowerCase()]) return;
    if (u.origin === location.origin && u.pathname === location.pathname && u.search === location.search && u.hash) return;
    show();
  });
})();
