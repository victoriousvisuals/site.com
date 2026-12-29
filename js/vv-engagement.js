(function(){
  'use strict';

  // Keep the Dashboard navigation item visibly active only on the dashboard landing area.
  var path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  if (path === '/client-dashboard' || path === '/client-dashboard/package-unavailable.html') {
    document.querySelectorAll('a.nav-link[href="/client-dashboard/"]').forEach(function(link){
      link.classList.add('active');
      link.setAttribute('aria-current','page');
    });
  }

  // Newsletter submission and thank-you redirect are handled by the
  // tested inline form + hidden_iframe pattern in each page footer.

  // Reveal the Support Our Mission image with the same gentle fade-up used by homepage images.
  var missionFrame = document.querySelector('.vv-mission-image.reveal-image');
  if (missionFrame) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      missionFrame.classList.add('is-visible');
    } else if ('IntersectionObserver' in window) {
      var missionObserver = new IntersectionObserver(function(entries, observer){
        entries.forEach(function(entry){
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, {threshold: 0.15, rootMargin: '0px 0px -40px 0px'});
      missionObserver.observe(missionFrame);
    } else {
      missionFrame.classList.add('is-visible');
    }
  }

  // Versioned key ensures an earlier dismissal does not suppress this invitation.
  var key = 'vvSocialInvitationSeen_v3_20261228';
  try { if (sessionStorage.getItem(key) === '1') return; } catch(e) {}

  function showInvitation(){
    if (document.getElementById('vv-social-invitation')) return;
    var overlay=document.createElement('div');
    overlay.className='vv-social-overlay';
    overlay.id='vv-social-invitation';
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-labelledby','vv-social-title');
    overlay.innerHTML='<section class="vv-social-card"><div class="vv-social-mark"><i class="bi bi-stars" aria-hidden="true"></i></div><h2 id="vv-social-title">Let’s stay connected!</h2><p>Follow, like and subscribe to Victorious Visuals for creative inspiration, new work and updates.</p><nav class="vv-social-list" aria-label="Victorious Visuals social media"><a href="https://www.facebook.com/designs.visuals" target="_blank" rel="noopener noreferrer"><i class="bi bi-facebook" aria-hidden="true"></i> Facebook</a><a href="https://x.com/designs_visuals" target="_blank" rel="noopener noreferrer"><i class="bi bi-twitter-x" aria-hidden="true"></i> X</a><a href="https://www.pinterest.com/designs_visuals" target="_blank" rel="noopener noreferrer"><i class="bi bi-pinterest" aria-hidden="true"></i> Pinterest</a><a href="https://www.youtube.com/@designs_visuals" target="_blank" rel="noopener noreferrer"><i class="bi bi-youtube" aria-hidden="true"></i> YouTube</a></nav><button type="button" class="vv-social-later">Later</button><small>Thank you for supporting our creative journey.</small></section>';
    document.body.appendChild(overlay);
    var later=overlay.querySelector('.vv-social-later');
    function dismiss(){try{sessionStorage.setItem(key,'1')}catch(e){} overlay.remove();}
    later.addEventListener('click',dismiss);
    later.focus({preventScroll:true});
  }
  function schedule(){window.setTimeout(showInvitation,5500);}
  if(document.readyState==='complete') schedule();
  else window.addEventListener('load',schedule,{once:true});
})();
