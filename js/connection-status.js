/* Victorious Visuals: genuine offline-status assistance.
   Avoid speed probes: a blocked/slow probe endpoint must not create false alarms. */
(function(){
  'use strict';
  if (window.__vvConnectionOverlayInstalled) return;
  window.__vvConnectionOverlayInstalled = true;
  var overlay;
  function createOverlay(){
    if (overlay || !document.body) return;
    overlay = document.createElement('div');
    overlay.id = 'vv-connection-overlay';
    overlay.setAttribute('role','alertdialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-live','assertive');
    overlay.setAttribute('aria-labelledby','vv-connection-title');
    overlay.innerHTML = '<div class="vv-connection-card"><div class="vv-connection-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.8a15.5 15.5 0 0 1 18.8-.9M5.2 12.2a10.5 10.5 0 0 1 8.4-2.1M8.8 15.7a5.4 5.4 0 0 1 3.3-.8M3 3l18 18"/><path d="M12 19h.01"/></svg></div><h2 id="vv-connection-title">Ooops! You’re Disconnected</h2><p id="vv-connection-message">It looks like your internet connection is off or has been interrupted.</p><div class="vv-connection-note">Please check your Wi-Fi or mobile data. Your page will remain open while you reconnect.</div><button type="button" class="vv-connection-retry" id="vv-connection-retry">Try Again</button><div class="vv-connection-foot">This message will disappear automatically when your connection is restored.</div></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('#vv-connection-retry').addEventListener('click', function(){
      if (navigator.onLine) hide();
      else this.textContent = 'Still offline — check your connection';
    });
  }
  function show(){
    if (!document.body) return;
    createOverlay();
    if (overlay) overlay.classList.add('vv-visible');
  }
  function hide(){ if (overlay) overlay.classList.remove('vv-visible'); }
  function init(){
    if (!document.body) { document.addEventListener('DOMContentLoaded',init,{once:true}); return; }
    if (!navigator.onLine) show();
    window.addEventListener('offline',show);
    window.addEventListener('online',hide);
  }
  init();
})();
