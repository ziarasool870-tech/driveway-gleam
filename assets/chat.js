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
  function add(ref, from, text){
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
  window.DGChat = { key: key, load: load, save: save, add: add, render: render, esc: esc };
})();
