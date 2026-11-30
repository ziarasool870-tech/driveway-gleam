/* Driveway Gleam — shared app-style touches: header elevation + scroll reveal.
   Progressive enhancement only: without JS (or without IntersectionObserver)
   everything stays fully visible. */
(function(){
  var head = document.querySelector('.site-head');
  function onScroll(){ if(head) head.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  var SEL = '.pkg, .card, .det-card, .formpanel, .track-card, .approve-panel, .lookupcard, .rev-panel, .guarantee, .plan__copy, main details';
  var els = Array.prototype.slice.call(document.querySelectorAll(SEL));
  if(!els.length) return;
  if(!('IntersectionObserver' in window)){
    return; /* leave everything visible */
  }
  document.documentElement.classList.add('js-rv');
  els.forEach(function(el){ el.classList.add('rv'); });
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, {threshold: .08, rootMargin: '0px 0px -6% 0px'});
  els.forEach(function(el){ io.observe(el); });
  /* Safety net: anything near the viewport that IO somehow missed still shows. */
  setTimeout(function(){
    els.forEach(function(el){
      if(el.getBoundingClientRect().top < window.innerHeight * 1.5) el.classList.add('in');
    });
  }, 2500);
})();
