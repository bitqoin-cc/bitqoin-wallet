/* Boot splash dismissal + cross-subdomain transition overlay (CSP-safe) */
(function () {
  var root = document.documentElement;
  var HOSTS = { 'bitqoin.cc': 1, 'explorer.bitqoin.cc': 1, 'wallet.bitqoin.cc': 1 };
  var timer = null;

  function hide() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    root.classList.add('btq-ready');
  }

  function show() {
    if (timer) clearTimeout(timer);
    root.classList.remove('btq-ready');
    timer = setTimeout(hide, 4000);
  }

  function dismissWhenReady() {
    requestAnimationFrame(function () {
      requestAnimationFrame(hide);
    });
  }

  if (document.readyState === 'complete') {
    dismissWhenReady();
  } else {
    window.addEventListener('load', dismissWhenReady, { once: true });
    setTimeout(hide, 4000);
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
