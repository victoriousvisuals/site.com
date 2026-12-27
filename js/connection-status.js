/* Victorious Visuals: offline and slow-connection assistance */
(function(){
  'use strict';
  if (window.__vvConnectionOverlayInstalled) return;
  window.__vvConnectionOverlayInstalled = true;
  var overlay, title, message, note, retryButton;
  var slowCount = 0, fastCount = 0, checking = false;
  var SLOW_MS = 4000, TIMEOUT_MS = 7000, CHECK_EVERY_MS = 8000;
  function createOverlay(){
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'vv-connection-overlay';
    overlay.setAttribute('role','alertdialog'); overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-live','assertive'); overlay.setAttribute('aria-labelledby','vv-connection-title');
    overlay.innerHTML = '<div class="vv-connection-card"><div class="vv-connection-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.8a15.5 15.5 0 0 1 18.8-.9M5.2 12.2a10.5 10.5 0 0 1 8.4-2.1M8.8 15.7a5.4 5.4 0 0 1 3.3-.8M3 3l18 18"/><path d="M12 19h.01"/></svg></div><h2 id="vv-connection-title">Ooops! Connection interrupted</h2><p id="vv-connection-message">It looks like your internet connection has been interrupted.</p><div class="vv-connection-note" id="vv-connection-note">Please check your Wi-Fi or mobile data. We will keep this page ready for you.</div><button type="button" class="vv-connection-retry" id="vv-connection-retry">Try Again</button><div class="vv-connection-foot">This message will disappear automatically when your connection is restored.</div></div>';
    document.body.appendChild(overlay);
    title=overlay.querySelector('#vv-connection-title'); message=overlay.querySelector('#vv-connection-message');
    note=overlay.querySelector('#vv-connection-note'); retryButton=overlay.querySelector('#vv-connection-retry');
    retryButton.addEventListener('click',function(){checkConnection(true);});
  }
  function show(state){
    if(!document.body)return; createOverlay();
    if(state==='offline'){
      title.textContent='Ooops! You’re Disconnected';
      message.textContent='It looks like your internet connection is off or has been interrupted.';
      note.textContent='Please check your Wi-Fi or mobile data. Your page will remain open while you reconnect.';
    }else{
      title.textContent='Ooops! Your Connection Is Slow';
      message.textContent='Your internet connection seems too weak to load this page smoothly.';
      note.textContent='You can wait a moment, check your connection, then try again. We will keep checking automatically.';
    }
    overlay.classList.add('vv-visible'); retryButton.disabled=false; retryButton.textContent='Try Again';
  }
  function hide(){if(overlay)overlay.classList.remove('vv-visible');}
  function probe(){
    var controller=new AbortController(), timer=setTimeout(function(){controller.abort();},TIMEOUT_MS);
    var url=new URL(window.location.href); url.searchParams.set('vv_connection_check',String(Date.now()));
    var started=Date.now();
    return fetch(url.toString(),{method:'GET',cache:'no-store',credentials:'same-origin',signal:controller.signal,headers:{'Cache-Control':'no-cache'}})
      .then(function(){return {ms:Date.now()-started};}).finally(function(){clearTimeout(timer);});
  }
  function checkConnection(manual){
    if(checking)return; if(!navigator.onLine){show('offline');return;} checking=true;
    if(manual&&retryButton){retryButton.disabled=true;retryButton.textContent='Checking connection…';}
    probe().then(function(result){
      if(result.ms>=SLOW_MS){slowCount++;fastCount=0;if(slowCount>=2)show('slow');}
      else{slowCount=0;fastCount++;if(result.ms<3000||fastCount>=2)hide();}
    }).catch(function(){fastCount=0;slowCount++;if(!navigator.onLine)show('offline');else if(slowCount>=2)show('slow');})
      .finally(function(){checking=false;if(retryButton&&overlay&&overlay.classList.contains('vv-visible')){retryButton.disabled=false;retryButton.textContent='Try Again';}});
  }
  function init(){
    if(!document.body){document.addEventListener('DOMContentLoaded',init,{once:true});return;}
    if(!navigator.onLine)show('offline');
    window.addEventListener('offline',function(){show('offline');});
    window.addEventListener('online',function(){slowCount=0;checkConnection(true);});
    checkConnection(false);
    window.setInterval(function(){if(document.visibilityState==='visible')checkConnection(false);},CHECK_EVERY_MS);
  }
  init();
})();
