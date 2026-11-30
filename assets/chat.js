/* Driveway Gleam — shared booking chat (v5).
   One thread per booking reference, stored on this device in localStorage
   under 'dg_chat_<REF>'. track.html (client view) and worker.html (detailer
   view) read and write the SAME thread, so both sides see one conversation.
   At launch this same thread moves to the live backend; the shape stays. */
(function(){
  function key(ref){ return 'dg_chat_' + String(ref || '').toUpperCase(); }
  function load(ref){
    try { return JSON.parse(localStorage.getItem(key(ref)) || '[]'); }
    catch(x){ return []; }
  }
  function save(ref, msgs){
    try { localStorage.setItem(key(ref), JSON.stringify(msgs)); } catch(x){}
  }
  /* Anti-leakage filter: contact details (phone / email) in a client or
     worker message are NOT sent. The sender gets one plain, non-punitive
     warning (pages listen for 'dg-chat-blocked'), and the attempt is
     counted on the booking, where the automatic checks can show it.
     System messages are never filtered. */
  function looksLikeContact(text){
    var t = String(text || '');
    if(/[\w.+-]+@[\w-]+\.[\w.]{2,}/.test(t)) return true;
    var runs = t.match(/[+\d][\d\s.\-()]{5,}\d/g) || [];
    for(var i = 0; i < runs.length; i++){
      if(runs[i].replace(/\D/g, '').length >= 7) return true;
    }
    return false;
  }
  function noteBlocked(ref){
    try {
      var all = JSON.parse(localStorage.getItem('dg_bookings') || '[]');
      all.forEach(function(b){
        if(String(b.ref).toUpperCase() === String(ref).toUpperCase()) b.leakAttempts = (b.leakAttempts || 0) + 1;
      });
      localStorage.setItem('dg_bookings', JSON.stringify(all));
    } catch(x){}
    try {
      document.dispatchEvent(new CustomEvent('dg-chat-blocked', {detail:{ref: ref}}));
    } catch(x){}
  }
  function add(ref, from, text){
    if((from === 'client' || from === 'worker') && looksLikeContact(text)){
      noteBlocked(ref);
      return null;
    }
    var msgs = load(ref);
    msgs.push({from: from, text: text, ts: Date.now()});
    save(ref, msgs);
    return msgs;
  }
  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function timeLabel(ts){
    try {
      return new Date(ts).toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
    } catch(x){ return ''; }
  }
  /* Render the thread into el. `me` is the viewing side ('client' on
     track.html, 'worker' on worker.html): that side's bubbles sit right. */
  function render(el, msgs, me, opts){
    opts = opts || {};
    if(!msgs.length){
      el.innerHTML = '<div class="chat-empty">' + (opts.emptyHTML || '') + '</div>';
      return;
    }
    el.innerHTML = msgs.map(function(m, i){
      if(m.from === 'system'){
        return '<div class="msg msg--sys"><div class="msg__b">' + esc(m.text) + '</div></div>';
      }
      var side = (m.from === me) ? 'me' : 'them';
      var fresh = (opts.animateLast && i === msgs.length - 1) ? ' msg--new' : '';
      return '<div class="msg msg--' + side + fresh + '"><div class="msg__b">' + esc(m.text) +
        '</div><div class="msg__t">' + esc(timeLabel(m.ts)) + '</div></div>';
    }).join('');
    requestAnimationFrame(function(){ el.scrollTop = el.scrollHeight; });
  }
  window.DGChat = { key: key, load: load, save: save, add: add, render: render, esc: esc, looksLikeContact: looksLikeContact };
})();
