/* Standalone Wallet-to-Checkout public address handoff (no private key access) */
(function () {
  var STORAGE_KEY = 'btq_saved_address';
  var ADDR_RE = /^Q[0-9a-fA-F]{78}$/;

  function saveIfValid(raw) {
    var val = (raw || '').trim();
    if (ADDR_RE.test(val)) {
      try { localStorage.setItem(STORAGE_KEY, val); } catch (e) {}
      return val;
    }
    return null;
  }

  function detectPublicAddress() {
    var el = document.getElementById('newAddress') || document.getElementById('walletAddress');
    if (el) {
      var found = saveIfValid(el.textContent);
      if (found) return found;
    }
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      if (stored && ADDR_RE.test(stored)) return stored;
    } catch (e) {}
    return null;
  }

  function syncGetBtqLinks() {
    var addr = detectPublicAddress();
    if (!addr) return;
    var links = document.querySelectorAll('a[href*="bitqoin.cc"]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      if (href.indexOf('#btq') !== -1) {
        links[i].setAttribute('href', 'https://bitqoin.cc/?address=' + encodeURIComponent(addr) + '#btq');
      }
    }
  }

  document.addEventListener('click', function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest('a[href*="bitqoin.cc"]') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';
    if (href.indexOf('#btq') === -1) return;
    var addr = detectPublicAddress();
    if (addr) {
      link.setAttribute('href', 'https://bitqoin.cc/?address=' + encodeURIComponent(addr) + '#btq');
    }
  }, true);

  if (typeof MutationObserver !== 'undefined') {
    var obs = new MutationObserver(syncGetBtqLinks);
    window.addEventListener('DOMContentLoaded', function () {
      syncGetBtqLinks();
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
  }
})();
