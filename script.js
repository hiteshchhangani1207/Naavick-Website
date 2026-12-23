/* NAAVICK LEGAL — Global JS */

// ─── NAV SCROLL ───
const nav = document.getElementById('siteNav');
if(nav && !nav.classList.contains('light')){
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  }, {passive:true});
}

// ─── REVEAL ON SCROLL ───
const reveals = document.querySelectorAll('.reveal');
if(reveals.length){
  const isMobile = window.innerWidth <= 600;
  const ro = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if(e.isIntersecting){
        e.target.classList.add('visible');
        ro.unobserve(e.target);
      }
    });
  }, {threshold:0.06, rootMargin: isMobile ? '0px 0px -24px 0px' : '0px 0px -64px 0px'});
  reveals.forEach(el => {
    // Elements already in viewport on page load reveal instantly — no flash of invisible content
    const r = el.getBoundingClientRect();
    if(r.top < window.innerHeight && r.bottom > 0){
      el.classList.add('visible');
    } else {
      ro.observe(el);
    }
  });
}

// ─── MOBILE MENU ───
function openMenu(){
  const m = document.getElementById('mobileMenu');
  if(m) m.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeMenu(){
  const m = document.getElementById('mobileMenu');
  if(m) m.classList.remove('open');
  document.body.style.overflow = '';
}

// ─── PAGE TRANSITION ───
(function(){

  var ov = document.createElement('div');
  ov.id = 'pt';
  var wh = document.createElement('div');
  wh.id = 'pt-w';
  wh.setAttribute('aria-hidden','true');
  ov.appendChild(wh);
  document.body.appendChild(ov);

  var busy = false;
  var PERIOD = 22000;
  var savedAngle = parseFloat(sessionStorage.getItem('pt-angle') || '0');
  var savedTime  = parseInt(sessionStorage.getItem('pt-time')  || '0');
  var angle = savedAngle + (savedTime ? ((Date.now() - savedTime) / PERIOD * 360) : 0);
  var lastTs = null;
  var rafId  = null;

  // Only spin while the overlay is on screen — never run idle in the background
  function spinLoop(ts){
    if(lastTs !== null){
      angle = (angle + (ts - lastTs) / PERIOD * 360) % 360;
      wh.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
    }
    lastTs = ts;
    rafId = requestAnimationFrame(spinLoop);
  }
  function startSpin(){ if(!rafId){ lastTs=null; rafId=requestAnimationFrame(spinLoop); } }
  function stopSpin(){ if(rafId){ cancelAnimationFrame(rafId); rafId=null; } }

  // ── EXIT: overlay + wheel fade in; navigate once overlay is fully opaque ──
  function exit(href){
    if(busy) return;
    busy = true;
    startSpin();
    ov.classList.add('pt-active');
    ov.classList.add('pt-visible');
    wh.style.transition = 'opacity 360ms cubic-bezier(0.25,0.46,0.45,0.94)';
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){
        wh.style.opacity = '1';
      });
    });
    setTimeout(function(){
      sessionStorage.setItem('pt',      '1');
      sessionStorage.setItem('pt-angle', angle.toFixed(2));
      sessionStorage.setItem('pt-time',  Date.now().toString());
      window.location.href = href;
    }, 460);
  }

  // ── ENTER: overlay starts opaque, dissolves to reveal new page ──
  function enter(){
    startSpin();
    ov.classList.add('pt-active');
    wh.style.transition = 'none';
    wh.style.opacity    = '1';
    ov.style.transition = 'none';
    ov.classList.add('pt-visible');
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){
        wh.style.transition = 'opacity 480ms cubic-bezier(0.25,0.46,0.45,0.94) 40ms';
        ov.style.transition = 'opacity 520ms cubic-bezier(0.25,0.46,0.45,0.94) 40ms';
        wh.style.opacity    = '0';
        ov.classList.remove('pt-visible');
        setTimeout(function(){
          ov.classList.remove('pt-active');
          stopSpin(); // no more style mutations once overlay is off screen
        }, 580);
      });
    });
  }

  document.addEventListener('click', function(e){
    var a = e.target.closest('a[href]');
    if(!a) return;
    var href = a.getAttribute('href');
    var tgt  = a.getAttribute('target');
    if(!href || tgt==='_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if(/^(https?:|mailto:|tel:|#)/.test(href)) return;
    var page = window.location.pathname.split('/').pop() || 'index.html';
    if(href === page || href === './'+page) return;
    e.preventDefault();
    exit(href);
  });

  if(sessionStorage.getItem('pt')){
    sessionStorage.removeItem('pt');
    sessionStorage.removeItem('pt-angle');
    sessionStorage.removeItem('pt-time');
    enter();
  }

})();

// ─── WATER PARALLAX (pull-quote band, all pages) ───
// Measures the section live every frame (no stale offsets after fonts/images
// load), eases toward the target so mouse-wheel steps glide instead of snap,
// caps travel inside the texture's overhang, and sleeps when settled.
(function(){
  var items = [];
  document.querySelectorAll('.pull-close').forEach(function(sec){
    var w = sec.querySelector('.pull-close-water');
    if(w) items.push({sec:sec, w:w, cur:0, tgt:0});
  });
  if(!items.length) return;

  var small   = window.matchMedia('(max-width:600px)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var running = false;
  function off(){ return small.matches || reduced.matches; }

  function measure(){
    var vh = window.innerHeight;
    items.forEach(function(it){
      var r = it.sec.getBoundingClientRect();
      var p = (vh - r.top) / (vh + r.height);   // 0 = below viewport, 1 = above
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      var amp = Math.min(160, r.height * 0.4);   // overhang is 50%, so 40% is always safe
      it.tgt = (p - 0.5) * 2 * amp;
      it.vis = r.bottom > -vh * 0.5 && r.top < vh * 1.5;
    });
  }
  function apply(it){
    it.w.style.transform = 'translate3d(0,' + it.cur.toFixed(2) + 'px,0)';
  }
  function frame(){
    measure();
    var moving = false;
    items.forEach(function(it){
      var d = it.tgt - it.cur;
      if(Math.abs(d) > 0.1){ it.cur += d * 0.12; moving = true; }
      else it.cur = it.tgt;
      if(it.vis) apply(it);
    });
    if(moving) requestAnimationFrame(frame); else running = false;
  }
  function kick(){
    if(off()) return;
    if(!running){ running = true; requestAnimationFrame(frame); }
  }
  function snap(){
    if(off()){ items.forEach(function(it){ it.cur = 0; it.w.style.transform = ''; }); return; }
    measure();
    items.forEach(function(it){ it.cur = it.tgt; apply(it); });  // start in place — no ease-in jump on load
  }

  snap();
  window.addEventListener('scroll', kick, {passive:true});
  window.addEventListener('resize', function(){ snap(); kick(); }, {passive:true});
  window.addEventListener('load', snap, {once:true});
})();

// ─── PAPER GRAIN TEXTURE ───
(function(){
  var g = document.createElement('div');
  g.id = 'nl-grain';
  g.setAttribute('aria-hidden','true');
  document.body.appendChild(g);
})();

// ─── LIVE CLOCK ───
(function(){
  var days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function pad(n){ return n < 10 ? '0'+n : ''+n; }
  function fmt(d){
    return days[d.getDay()] + ', ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  var p = document.createElement('p');
  p.id = 'nl-clock';
  var fb = document.querySelector('.footer-bottom');
  if(!fb) return;
  fb.appendChild(p);
  function tick(){ p.textContent = fmt(new Date()); }
  tick();
  setInterval(tick, 1000);
})();
