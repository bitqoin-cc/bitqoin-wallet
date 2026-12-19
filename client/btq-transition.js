/* Boot splash dismissal + cross-subdomain transition overlay (ordered cycle, CSP-safe) */
(function () {
  var root = document.documentElement;
  var HOSTS = { 'bitqoin.cc': 1, 'explorer.bitqoin.cc': 1, 'wallet.bitqoin.cc': 1 };
  var PHRASES = ['Accessing wallet…'];
  var CYCLE_NEXT_KEY = 'btq_p_next';
  var CYCLE_CUR_KEY = 'btq_p_cur';
  var CYCLE_TS_KEY = 'btq_p_ts';
  var ARRIVAL_TTL_MS = 20000;
  var SAFETY_MS = 4000;
  var overlay = null;
  var imgEl = null;
  var ghostEl = null;
  var liveEl = null;
  var timer = null;
  var isColdPending = false;

  function clearTimers() {
    if (timer) { clearTimeout(timer); timer = null; }
  }

  function readCycleVal(key) {
    try {
      var m = document.cookie.match(new RegExp('(?:^|; )' + key + '=([^;]*)'));
      if (m) return decodeURIComponent(m[1]);
    } catch (_) {}
    try {
      return window.localStorage.getItem(key);
    } catch (_) {}
    return null;
  }

  function writeCycleVal(key, val) {
    var s = String(val);
    try {
      var parts = [key + '=' + encodeURIComponent(s), 'path=/', 'max-age=2592000', 'SameSite=Lax'];
      if (/(^|\.)bitqoin\.cc$/i.test(location.hostname)) parts.push('domain=.bitqoin.cc');
      if (location.protocol === 'https:') parts.push('Secure');
      document.cookie = parts.join('; ');
    } catch (_) {}
    try {
      window.localStorage.setItem(key, s);
    } catch (_) {}
  }

  function pickPhrase(isArrival) {
    var len = PHRASES.length;
    var now = Date.now();
    if (isArrival) {
      var ts = parseInt(readCycleVal(CYCLE_TS_KEY) || '0', 10);
      var cur = parseInt(readCycleVal(CYCLE_CUR_KEY) || '-1', 10);
      if (cur >= 0 && cur < len && ts > 0 && now - ts < ARRIVAL_TTL_MS && now >= ts - 2000) {
        return PHRASES[cur];
      }
    }
    var next = parseInt(readCycleVal(CYCLE_NEXT_KEY) || '0', 10);
    if (isNaN(next) || next < 0 || next >= len) next = 0;
    writeCycleVal(CYCLE_CUR_KEY, next);
    writeCycleVal(CYCLE_TS_KEY, now);
    writeCycleVal(CYCLE_NEXT_KEY, (next + 1) % len);
    return PHRASES[next];
  }

  function whenLogoReady(node, cb) {
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      cb();
    }
    if (!node) {
      finish();
      return;
    }
    if (node.complete && node.naturalWidth > 0) {
      if (typeof node.decode === 'function') {
        node.decode().then(finish, finish);
      } else {
        finish();
      }
      return;
    }
    node.addEventListener('load', function () {
      if (typeof node.decode === 'function') {
        node.decode().then(finish, finish);
      } else {
        finish();
      }
    }, { once: true });
    node.addEventListener('error', finish, { once: true });
  }

  function ensureOverlay() {
    if (overlay && overlay.parentNode) return overlay;
    if (!document.body) return null;
    var existing = document.getElementById('btq-app-transition');
    if (existing) {
      overlay = existing;
      imgEl = existing.querySelector('.btq-boot-mark');
      ghostEl = existing.querySelector('.btq-type-ghost-text');
      liveEl = existing.querySelector('.btq-type-live-text');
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
    img.decoding = 'sync';
    img.loading = 'eager';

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
    imgEl = img;
    return overlay;
  }

  function applyPhrase(ov, phrase) {
    if (ghostEl) ghostEl.textContent = phrase;
    if (liveEl) liveEl.textContent = phrase;
    ov.setAttribute('aria-hidden', 'false');
  }

  function hide() {
    isColdPending = false;
    clearTimers();
    root.classList.add('btq-ready');
    var ov = overlay || document.getElementById('btq-app-transition');
    if (ov) {
      ov.classList.remove('is-active');
      ov.setAttribute('aria-hidden', 'true');
    }
  }

  function show(withText) {
    isColdPending = false;
    clearTimers();
    var ov = ensureOverlay();
    if (!ov) {
      root.classList.remove('btq-ready');
      timer = window.setTimeout(hide, SAFETY_MS);
      return;
    }
    if (withText) {
      applyPhrase(ov, pickPhrase(false));
      ov.classList.add('fx-on');
    } else {
      if (ghostEl) ghostEl.textContent = '';
      if (liveEl) liveEl.textContent = '';
      ov.setAttribute('aria-hidden', 'false');
      ov.classList.remove('fx-on');
    }
    ov.classList.add('is-active');
    root.classList.add('btq-ov-mounted');
    void ov.offsetWidth;
    timer = window.setTimeout(hide, SAFETY_MS);
  }

  function mountColdBoot() {
    if (root.classList.contains('btq-ready')) return;
    var ov = ensureOverlay();
    if (!ov || root.classList.contains('btq-ready')) return;
    isColdPending = true;
    applyPhrase(ov, pickPhrase(true));
    whenLogoReady(imgEl, function () {
      if (!isColdPending || root.classList.contains('btq-ready')) return;
      isColdPending = false;
      ov.classList.add('is-active');
      ov.classList.add('fx-on');
      root.classList.add('btq-ov-mounted');
    });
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
    show(u.hostname.toLowerCase() === 'wallet.bitqoin.cc');
  });
})();

/* btq-unified-mobile-menu-close */
if (typeof document !== "undefined" && !window.__btqMenuCloseBound) {
  window.__btqMenuCloseBound = true;
  document.addEventListener("click", function (e) {
    var link = e.target && e.target.closest ? e.target.closest(".btq-unified-menu-drawer a[href^='/']") : null;
    if (!link) return;
    var details = link.closest("details.btq-unified-mobile-menu");
    if (details) details.removeAttribute("open");
  });
}
