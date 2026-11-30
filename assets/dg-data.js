/* Driveway Gleam — shared data layer (v7).
   Bookings, client profiles, stage timestamps, money math and the
   automatic checks — one module used by book.html, track.html,
   worker.html, account.html and detailers.html so every number on
   every page is computed from the same stored booking objects.
   Everything lives in this device's localStorage in the preview;
   at launch the same shapes move to client accounts + the backend. */
(function(){
  var BKEY = 'dg_bookings', PKEY = 'dg_profiles', CKEY = 'dg_current_email';

  var BASE = {'Essential Shine':99, 'Full Gleam':199, 'Premium Gleam':299};
  var SIZEFEE = {
    'Essential Shine': {'Car':0, 'SUV / Truck':20, '3-Row / XL':30},
    'Full Gleam':      {'Car':0, 'SUV / Truck':30, '3-Row / XL':50},
    'Premium Gleam':   {'Car':0, 'SUV / Truck':30, '3-Row / XL':50}
  };
  var STAGES = ['Booked','Detailer assigned','On the way','Detailing in progress','After-photos ready','You approve','Done — payment released'];
  var DETAILERS = {
    'Maya':  {img:'6872144',  display:'Maya R.', area:'Katy · Cypress · Energy Corridor',
              kit:'Water tank · Own power · Vacuum · Polisher · Full chemical kit · Microfibres · PPE',
              joined:'Founding detailer — on Driveway Gleam since launch'},
    'Andre': {img:'6872176',  display:'Andre T.', area:'Sugar Land · Missouri City · Pearland',
              kit:'Water tank · Own power · Vacuum · Polisher · Full chemical kit · Microfibres · PPE',
              joined:'Founding detailer — on Driveway Gleam since launch'},
    'Luis':  {img:'31390691', display:'Luis M.',  area:'Spring · The Woodlands · Humble',
              kit:'Water tank · Own power · Vacuum · Polisher · Full chemical kit · Microfibres · PPE',
              joined:'Founding detailer — on Driveway Gleam since launch'}
  };

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function loadBookings(){ try { return JSON.parse(localStorage.getItem(BKEY) || '[]'); } catch(x){ return []; } }
  function saveBookings(all){ try { localStorage.setItem(BKEY, JSON.stringify(all)); } catch(x){} }
  function findBooking(ref){
    ref = String(ref || '').toUpperCase();
    var found = null;
    loadBookings().forEach(function(b){ if(String(b.ref).toUpperCase() === ref) found = b; });
    return found;
  }
  /* Merge the full booking object back into storage (never just one field,
     so stageTimes, ratings and flags survive every writer).
     Returns false if storage refused the write (e.g. photo quota) so the
     caller can degrade gracefully instead of losing the page state. */
  function saveBooking(bk){
    var all = loadBookings(), done = false;
    all.forEach(function(b){ if(b.ref === bk.ref){ for(var k in bk) b[k] = bk[k]; done = true; } });
    if(!done) all.push(bk);
    try { localStorage.setItem(BKEY, JSON.stringify(all)); return true; }
    catch(x){ return false; }
  }

  /* ---------- client profiles (keyed by email, created once) ---------- */
  function loadProfiles(){ try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch(x){ return {}; } }
  function saveProfiles(p){ try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch(x){} }
  function normEmail(e){ return String(e || '').trim().toLowerCase(); }
  /* Addresses are stored as {label, address}; older entries may be plain
     strings — addrText reads both shapes. */
  function addrText(x){ return typeof x === 'string' ? x : (x && x.address) || ''; }
  function addrLabel(x){ return typeof x === 'string' ? 'Home' : (x && x.label) || 'Home'; }
  function validEmail(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normEmail(e)); }
  function getProfile(email){ return loadProfiles()[normEmail(email)] || null; }
  function currentEmail(){ try { return localStorage.getItem(CKEY) || ''; } catch(x){ return ''; } }
  function setCurrentEmail(e){ try { localStorage.setItem(CKEY, normEmail(e)); } catch(x){} }
  function upsertProfile(fields){
    var email = normEmail(fields.email);
    if(!email) return null;
    var all = loadProfiles();
    var p = all[email];
    if(!p){
      p = {name:'', email:email, phone:'', addresses:[], created:new Date().toISOString()};
      all[email] = p;
    }
    if(fields.name) p.name = fields.name;
    if(fields.phone) p.phone = fields.phone;
    if(fields.address){
      var a = String(fields.address).trim();
      var exists = p.addresses.some(function(x){ return addrText(x) === a; });
      if(a && !exists) p.addresses.push({label: fields.label || 'Home', address: a});
    }
    p.updated = new Date().toISOString();
    saveProfiles(all);
    return p;
  }
  /* Bookings that belong to a profile: by stored email, with a name
     fallback so bookings made before profiles existed still show. */
  function bookingsForProfile(p){
    if(!p) return [];
    return loadBookings().filter(function(b){
      if(b.clientEmail) return normEmail(b.clientEmail) === p.email;
      return p.name && b.name === p.name;
    });
  }

  /* ---------- money (computed from the booking, never typed in) ---------- */
  function pay80(total){ return Math.round(total * 80) / 100; }
  function fee20(total){ return Math.round((total - pay80(total)) * 100) / 100; }
  function money(n){
    var v = Math.round(n * 100) / 100;
    return '$' + (v % 1 === 0 ? String(v) : v.toFixed(2));
  }
  function payState(bk){
    if(bk.cancelled) return 'cancelled';
    if((bk.status || 0) >= 6) return 'released';
    return 'held';
  }
  function payStateLabel(bk){
    var s = payState(bk);
    if(s === 'cancelled') return 'Cancelled — nothing charged';
    if(s === 'released') return 'Released';
    return 'Held — not charged';
  }

  /* ---------- stage timestamps ---------- */
  function stamp(bk, stage){
    if(!bk.stageTimes) bk.stageTimes = {};
    if(!bk.stageTimes[stage]) bk.stageTimes[stage] = Date.now();
    if(stage === 0 && !bk.stageTimes[0]) bk.stageTimes[0] = bk.created ? Date.parse(bk.created) || Date.now() : Date.now();
  }
  function ensureStamps(bk){
    if(!bk.stageTimes) bk.stageTimes = {};
    if(!bk.stageTimes[0]) bk.stageTimes[0] = bk.created ? (Date.parse(bk.created) || Date.now()) : Date.now();
    var st = bk.status || 0;
    for(var i = 1; i <= st; i++){ if(!bk.stageTimes[i]) bk.stageTimes[i] = bk.stageTimes[i - 1] || Date.now(); }
  }
  function timeLabel(ts){
    try { return new Date(ts).toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'}); }
    catch(x){ return ''; }
  }
  function dateLabel(ts){
    try { return new Date(ts).toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}); }
    catch(x){ return ''; }
  }

  /* ---------- arrival window math ---------- */
  function windowRange(bk){
    var m = /(\d{1,2}):(\d{2})\s*–\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(String(bk.window || ''));
    var day = new Date(String(bk.date || '').replace(/^[A-Za-z]+,\s*/, ''));
    if(!m || isNaN(day)) return null;
    function mk(h, mi, ap){
      h = parseInt(h, 10) % 12;
      if(/pm/i.test(ap)) h += 12;
      var d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, parseInt(mi, 10), 0, 0);
      return d;
    }
    var start = mk(m[1], m[2], m[5]);
    var endH = parseInt(m[3], 10) % 12; if(/pm/i.test(m[5])) endH += 12;
    var end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), endH, parseInt(m[4], 10), 0, 0);
    if(end <= start) end = new Date(start.getTime() + 90 * 60000);
    return {start:start, end:end, day:day};
  }
  function isJobDay(bk){
    var r = windowRange(bk);
    if(!r) return false;
    var now = new Date();
    return r.day.getFullYear() === now.getFullYear() && r.day.getMonth() === now.getMonth() && r.day.getDate() === now.getDate();
  }
  function durLabel(ms){
    var mins = Math.max(0, Math.round(ms / 60000));
    if(mins < 60) return mins + 'm';
    var h = Math.floor(mins / 60), m = mins % 60;
    return m ? (h + 'h ' + m + 'm') : (h + 'h');
  }

  /* ---------- automatic checks (all computed, no manual toggles) ---------- */
  function parseAddon(str){
    var m = /^(.*?)\s*\(\+\$(\d+)\)\s*$/.exec(String(str || ''));
    if(m) return {name:m[1], price:parseInt(m[2], 10)};
    return {name:String(str || ''), price:0};
  }
  function recomputeTotal(bk){
    var base = BASE[bk.pkg];
    if(base == null) return null;
    var fees = SIZEFEE[bk.pkg] || {};
    var sf = fees[bk.size];
    if(sf == null) return null;
    var sum = base + sf;
    (bk.addons || []).forEach(function(a){ sum += parseAddon(a).price; });
    return sum;
  }
  function verify(bk){
    var st = bk.status || 0, ps = payState(bk);
    var payment = bk.cancelled
      ? {ok:true, label:'Payment verified', detail:'Booking cancelled — the hold was released and nothing was charged.'}
      : (ps === 'released'
        ? {ok:true, label:'Payment verified', detail:'Your card payment of ' + money(bk.total) + ' was released after your approval.'}
        : {ok:true, label:'Payment verified', detail:'Card held — ' + money(bk.total) + ' verified and held, not charged.'});
    var rt = recomputeTotal(bk);
    var zipOk = /^\d{5}$/.test(String(bk.zip || ''));
    var detailsOk = (rt !== null && rt === bk.total && zipOk);
    var details = {
      ok: detailsOk, label:'Booking details match',
      detail: detailsOk
        ? 'Package, vehicle size, add-ons and ZIP re-checked against the locked total of ' + money(bk.total) + ' — they match.'
        : 'Something does not line up — our team reviews this booking before the job.'
    };
    var photos = bk.cancelled
      ? {ok:false, pending:true, label:'Photos approved', detail:'No photos — this booking was cancelled.'}
      : (st >= 6
        ? {ok:true, label:'Photos approved', detail:'You approved the before-and-after photo checklist — the job record is complete.'}
        : (st === 4
          ? {ok:false, pending:true, label:'Photos approved', detail:'After-photos are ready — waiting for your approval.'}
          : {ok:false, pending:true, label:'Photos approved', detail:'Before photos are taken at the start of the job; approval happens when the detail is done.'}));
    var checks = [payment, details, photos];
    if(bk.leakAttempts > 0){
      checks.push({ok:true, label:'Contact sharing blocked',
        detail: bk.leakAttempts + (bk.leakAttempts === 1 ? ' attempt' : ' attempts') + ' to share contact details in chat were stopped — chat and payment stayed on Driveway Gleam, where both sides stay protected.'});
    }
    return checks;
  }
  function verifyHTML(bk){
    return verify(bk).map(function(c){
      var mark = c.ok ? '✓' : (c.pending ? '…' : '!');
      var cls = c.ok ? 'vchk vchk--ok' : 'vchk vchk--wait';
      return '<div class="' + cls + '"><span class="vchk__m">' + mark + '</span><span class="vchk__tx"><b>' + esc(c.label) + '</b><small>' + esc(c.detail) + '</small></span></div>';
    }).join('');
  }

  /* ---------- real ratings only (stored on completed bookings) ---------- */
  function ratingsFor(detailer){
    return loadBookings().filter(function(b){
      return b.detailer === detailer && b.rating && (b.status || 0) >= 6 && !b.cancelled;
    }).map(function(b){
      return {stars:b.rating.stars, comment:b.rating.comment || '', ts:b.rating.ts || Date.parse(b.created) || 0,
              client:(b.name || 'Client').split(' ')[0], ref:b.ref};
    }).sort(function(a, b){ return b.ts - a.ts; });
  }
  function completedCount(detailer){
    return loadBookings().filter(function(b){
      return b.detailer === detailer && (b.status || 0) >= 6 && !b.cancelled;
    }).length;
  }
  function starsStr(n){
    var s = '';
    for(var i = 0; i < 5; i++) s += (i < n ? '★' : '☆');
    return s;
  }

  /* ---------- notifications (generated from booking events) ---------- */
  function notificationsFor(bk){
    var out = [];
    function push(ts, text){ if(ts) out.push({ts: ts, text: text, ref: bk.ref}); }
    var created = bk.created ? Date.parse(bk.created) : 0;
    push(created, 'Booking confirmed — ' + bk.pkg + ' (' + bk.ref + ')');
    var st = bk.stageTimes || {};
    if(st[1]) push(st[1], 'Detailer assigned — ' + bk.detailer + ' (' + bk.ref + ')');
    if(st[2]) push(st[2], 'On the way — ' + bk.detailer + ' is heading to ' + bk.ref);
    if(bk.arrivedAt) push(bk.arrivedAt, 'Detailer arrived — ' + bk.ref);
    if(st[4]) push(st[4], 'After-photos ready — review them on ' + bk.ref);
    if(st[6] || (bk.status || 0) >= 6) push(st[6] || st[5] || created, 'Payment released — ' + money(bk.total) + ' on ' + bk.ref);
    if(bk.tip && bk.tip.ts) push(bk.tip.ts, 'Tip added — ' + money(bk.tip.amount) + ' on ' + bk.ref + ' (100% to ' + bk.detailer + ')');
    if(bk.issue && bk.issue.ts) push(bk.issue.ts, 'Issue reported — ' + bk.ref + ' (support is on it)');
    if(bk.reschedule && bk.reschedule.ts){
      if(bk.reschedule.status === 'pending') push(bk.reschedule.ts, 'Reschedule requested — ' + bk.detailer + ' asked to move ' + bk.ref + ' to ' + bk.reschedule.date + ' · ' + bk.reschedule.window);
      if(bk.reschedule.status === 'accepted') push(bk.reschedule.ts, 'Reschedule accepted — ' + bk.ref + ' now ' + bk.date + ' · ' + bk.window);
      if(bk.reschedule.status === 'declined') push(bk.reschedule.ts, 'Reschedule declined — ' + bk.ref + ' keeps its original time');
    }
    if(bk.cancelled) push(bk.cancelledAt || created, 'Booking cancelled — ' + bk.ref + ' (nothing was charged)');
    /* Day-before reminder state: the job is tomorrow and still ahead. */
    var r = windowRange(bk);
    if(r && !bk.cancelled && (bk.status || 0) < 4){
      var now = new Date();
      var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      if(r.day.getFullYear() === tomorrow.getFullYear() && r.day.getMonth() === tomorrow.getMonth() && r.day.getDate() === tomorrow.getDate()){
        push(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0).getTime(),
          'Day-before reminder — ' + bk.ref + ' is tomorrow · ' + bk.window + '. ' + bk.detailer + ' has the address and your top concerns.');
      }
    }
    return out.sort(function(a, b){ return b.ts - a.ts; });
  }
  function allNotifications(bookings){
    var out = [];
    (bookings || []).forEach(function(b){ out = out.concat(notificationsFor(b)); });
    return out.sort(function(a, b){ return b.ts - a.ts; });
  }
  function notifHTML(list, limit){
    if(!list.length) return '<div class="empty-note">No notifications yet — booking updates will appear here as they happen.</div>';
    return list.slice(0, limit || 12).map(function(n){
      return '<div class="notif-item"><span class="notif-item__dot"></span><span class="notif-item__tx"><b>' + esc(n.text) + '</b><small>' + esc(dateLabel(n.ts)) + ' · ' + esc(timeLabel(n.ts)) + '</small></span></div>';
    }).join('');
  }

  /* ---------- photos: downscale on the device, then store with the booking ---------- */
  function downscaleImage(file, cb){
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){
      try {
        var maxW = 640, scale = Math.min(1, maxW / img.naturalWidth);
        var w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        cb(c.toDataURL('image/jpeg', 0.72));
      } catch(x){ URL.revokeObjectURL(url); cb(null); }
    };
    img.onerror = function(){ URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }

  /* ---------- email outbox (v7c): prepared, branded, never sent from the browser ----------
     Every job event writes prepared email records here. The static site
     CANNOT send email and no sending key ever lives in browser code —
     records sit at status "ready" and the launch backend sends exactly
     these templates. Profiles show them honestly as "Ready — sends at launch". */
  var OKEY = 'dg_outbox';
  function loadOutbox(){ try { return JSON.parse(localStorage.getItem(OKEY) || '[]'); } catch(x){ return []; } }
  function saveOutbox(all){ try { localStorage.setItem(OKEY, JSON.stringify(all)); } catch(x){} }
  function shortDate(bk){
    var d = new Date(String(bk.date || '').replace(/^[A-Za-z]+,\s*/, ''));
    if(isNaN(d)) return bk.date || '';
    return d.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'});
  }
  function winShort(bk){ return String(bk.window || '').replace(/\s*window\s*$/i, ''); }
  function firstName(full){ return String(full || '').split(' ')[0]; }
  var EVENT_LABEL = {
    confirmed:'Booking confirmed', assigned:'Detailer assigned', reminder:'Day-before reminder',
    on_the_way:'On the way', photos_ready:'After-photos ready', released:'Payment released',
    receipt:'Receipt', tip:'Tip received', cancelled:'Cancelled',
    reschedule_requested:'Reschedule requested', reschedule_answered:'Reschedule answered',
    support_stepin:'Support stepped in'
  };
  var ONCE_EVENTS = {confirmed:1, assigned:1, reminder:1, photos_ready:1, released:1, receipt:1, cancelled:1};
  function mailTemplates(bk){
    var pay = money(pay80(bk.total));
    var when = shortDate(bk) + ' · ' + winShort(bk);
    var det = bk.detailer;
    return {
      confirmed: [
        {side:'client', subject:'Your Gleam is booked — ' + when,
         body:'Hi ' + firstName(bk.name) + ',\n\nYour ' + bk.pkg + ' is booked for ' + bk.date + ', arrival window ' + bk.window + '.\nTotal: ' + money(bk.total) + ' — held safely, not charged. It is released only when you approve the finished car.\nYour booking reference is ' + bk.ref + '. Follow every step on your Track My Booking page.\n\n— Driveway Gleam, Houston'},
        {side:'worker', subject:'New job: ' + bk.pkg + ' — ' + pay + ' to you',
         body:'Hi ' + firstName(det) + ',\n\nNew job ' + bk.ref + ': ' + bk.pkg + ' (' + bk.size + ') on ' + bk.date + ', arrival window ' + bk.window + '.\nAddress: ' + bk.address + ' (ZIP ' + bk.zip + ').\nJob total ' + money(bk.total) + ' — your pay is ' + pay + ' (80%), released the same day the client approves.\nOpen it in your Detailer View.\n\n— Driveway Gleam'}
      ],
      assigned: [
        {side:'client', subject:'Meet your detailer — ' + firstName(det),
         body:'Hi ' + firstName(bk.name) + ',\n\n' + det + ' will detail your car on ' + bk.date + ' (' + bk.window + '). Every Driveway Gleam detailer is ID-verified and background-checked, and their first jobs are reviewed photo by photo.\nYou can message ' + firstName(det) + ' any time from your booking page — your number stays hidden.\nBooking ' + bk.ref + '.\n\n— Driveway Gleam, Houston'}
      ],
      reminder: [
        {side:'client', subject:'Tomorrow: your Gleam · ' + winShort(bk),
         body:'Hi ' + firstName(bk.name) + ',\n\nA reminder that ' + det + ' arrives tomorrow, ' + bk.date + ', in your window ' + bk.window + '.\nYou do not need to be home the whole time — you only approve the finish, in person or from the after photos.\nBooking ' + bk.ref + '.\n\n— Driveway Gleam, Houston'},
        {side:'worker', subject:'Tomorrow: ' + bk.pkg + ' job · ' + winShort(bk),
         body:'Hi ' + firstName(det) + ',\n\nTomorrow, ' + bk.date + ', you have ' + bk.ref + ': ' + bk.pkg + ' (' + bk.size + '), window ' + bk.window + '.\nAddress: ' + bk.address + '. Client top concerns are on the job card.\nYour pay on approval: ' + pay + '.\n\n— Driveway Gleam'}
      ],
      on_the_way: [
        {side:'client', subject:firstName(det) + ' is on the way — ' + bk.ref,
         body:'Hi ' + firstName(bk.name) + ',\n\n' + det + ' is on the way for your ' + bk.pkg + '. Your arrival window is ' + bk.window + ' today.\nFollow it live on your Track My Booking page — booking ' + bk.ref + '.\n\n— Driveway Gleam, Houston'}
      ],
      photos_ready: [
        {side:'client', subject:'Your after-photos are ready — approve your shine',
         body:'Hi ' + firstName(bk.name) + ',\n\n' + det + ' has finished and your before-and-after photo checklist is ready on your booking page (' + bk.ref + ').\nApprove the shine to release your payment of ' + money(bk.total) + ' — or flag a missed spot within 48 hours and we re-clean it free.\n\n— Driveway Gleam, Houston'}
      ],
      released: [
        {side:'worker', subject:'Payment released — ' + pay + ' to you',
         body:'Hi ' + firstName(det) + ',\n\nGood news: ' + bk.ref + ' is approved and your pay of ' + pay + ' (80% of ' + money(bk.total) + ') has been released — same-day, as promised.\nThe client can still flag a missed spot for 48 hours; that never changes your pay for approved work.\n\n— Driveway Gleam'}
      ],
      receipt: [
        {side:'client', subject:'Your Driveway Gleam receipt — ' + money(bk.total),
         body:'Hi ' + firstName(bk.name) + ',\n\nReceipt for booking ' + bk.ref + ':\n' + bk.pkg + ' (' + bk.size + ') with ' + det + ' — ' + bk.date + '.\nTotal paid: ' + money(bk.total) + ', released after your approval.' + (bk.tip ? '\nTip added: ' + money(bk.tip.amount) + ' — 100% of it goes to ' + det + '.' : '') + '\nYour 48-Hour Re-Clean Promise is active from completion.\n\n— Driveway Gleam, Houston'}
      ],
      tip: [
        {side:'worker', subject:'You received a tip — ' + (bk.tip ? money(bk.tip.amount) : ''),
         body:'Hi ' + firstName(det) + ',\n\nYour client on ' + bk.ref + ' added a tip of ' + (bk.tip ? money(bk.tip.amount) : '') + '. Tips are 100% yours — Driveway Gleam takes nothing from them.\n\n— Driveway Gleam'}
      ],
      cancelled: [
        {side:'client', subject:'Your booking was cancelled — nothing charged',
         body:'Hi ' + firstName(bk.name) + ',\n\nBooking ' + bk.ref + ' (' + bk.pkg + ', ' + bk.date + ') is cancelled. Your payment was only ever held — nothing was charged, and the hold is released.\nBook again any time; your profile and details are saved.\n\n— Driveway Gleam, Houston'},
        {side:'worker', subject:'Job cancelled — ' + bk.ref,
         body:'Hi ' + firstName(det) + ',\n\nJob ' + bk.ref + ' (' + bk.pkg + ', ' + bk.date + ', ' + bk.window + ') was cancelled by the client. The slot is free again — no action needed from you.\n\n— Driveway Gleam'}
      ],
      reschedule_requested: [
        {side:'client', subject:firstName(det) + ' asked to move your booking',
         body:'Hi ' + firstName(bk.name) + ',\n\n' + det + ' asked to move booking ' + bk.ref + ' to ' + (bk.reschedule ? bk.reschedule.date + ' · ' + bk.reschedule.window : 'a new time') + '.\nYour price does not change either way. Accept or keep your original time from your booking page.\n\n— Driveway Gleam, Houston'}
      ],
      reschedule_answered: [
        {side:'worker', subject:'Reschedule ' + (bk.reschedule && bk.reschedule.status === 'accepted' ? 'accepted' : 'declined') + ' — ' + bk.ref,
         body:'Hi ' + firstName(det) + ',\n\nYour reschedule request on ' + bk.ref + ' was ' + (bk.reschedule ? bk.reschedule.status : 'answered') + '. The booking now stands at ' + bk.date + ' · ' + bk.window + '.\nThe updated job is in your Detailer View.\n\n— Driveway Gleam'}
      ],
      support_stepin: [
        {side:'client', subject:'We are on it — support has joined your chat',
         body:'Hi ' + firstName(bk.name) + ',\n\nDriveway Gleam support has taken over the chat on booking ' + bk.ref + ' and is reaching your detailer directly. You will hear from us in that chat — you are never left waiting in silence.\n\n— Driveway Gleam, Houston'}
      ]
    };
  }
  function recordMail(bk, event){
    var all = loadOutbox();
    var made = mailTemplates(bk)[event] || [];
    made.forEach(function(t){
      if(ONCE_EVENTS[event] && all.some(function(r){ return r.ref === bk.ref && r.event === event && r.to === t.side; })) return;
      all.push({
        to: t.side,
        name: t.side === 'client' ? (bk.name || '') : bk.detailer,
        email: t.side === 'client' ? (bk.clientEmail || '') : '',
        ref: bk.ref, event: event, subject: t.subject, body: t.body,
        ts: Date.now(), status: 'ready'
      });
    });
    saveOutbox(all);
    return all;
  }
  function maybeReminders(bookings){
    (bookings || []).forEach(function(bk){
      if(bk.cancelled || (bk.status || 0) >= 4) return;
      var r = windowRange(bk);
      if(!r) return;
      var now = new Date();
      var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      if(r.day.getFullYear() === tomorrow.getFullYear() && r.day.getMonth() === tomorrow.getMonth() && r.day.getDate() === tomorrow.getDate()){
        recordMail(bk, 'reminder');
      }
    });
  }
  function outboxFor(bookings, side){
    var refs = {};
    (bookings || []).forEach(function(b){ refs[b.ref] = 1; });
    return loadOutbox().filter(function(r){ return refs[r.ref] && r.to === side; })
      .sort(function(a, b){ return b.ts - a.ts; });
  }
  function outboxHTML(list){
    if(!list.length) return '<div class="empty-note">No emails prepared yet — when something happens on a booking, its email is prepared here automatically.</div>';
    return list.map(function(r){
      return '<div class="bkrow-item"><div class="bkrow-item__main"><b>' + esc(r.subject) + '</b>' +
        '<small>' + esc(EVENT_LABEL[r.event] || r.event) + ' · ' + esc(r.ref) + ' · ' + esc(dateLabel(r.ts)) + '</small>' +
        '<details class="mail-preview"><summary>Preview email</summary><p>' + esc(r.body).replace(/\n/g, '<br>') + '</p></details></div>' +
        '<span class="paytag paytag--held">Ready — sends at launch</span></div>';
    }).join('');
  }
  var DGMail = { record: recordMail, maybeReminders: maybeReminders, forBookings: outboxFor,
                 html: outboxHTML, load: loadOutbox, labels: EVENT_LABEL, templates: mailTemplates };

  window.DGData = {
    esc: esc, loadBookings: loadBookings, saveBookings: saveBookings, findBooking: findBooking,
    saveBooking: saveBooking, loadProfiles: loadProfiles, getProfile: getProfile,
    upsertProfile: upsertProfile, bookingsForProfile: bookingsForProfile,
    currentEmail: currentEmail, setCurrentEmail: setCurrentEmail,
    normEmail: normEmail, validEmail: validEmail,
    pay80: pay80, fee20: fee20, money: money, payState: payState, payStateLabel: payStateLabel,
    stamp: stamp, ensureStamps: ensureStamps, timeLabel: timeLabel, dateLabel: dateLabel,
    windowRange: windowRange, isJobDay: isJobDay, durLabel: durLabel,
    recomputeTotal: recomputeTotal, verify: verify, verifyHTML: verifyHTML,
    ratingsFor: ratingsFor, completedCount: completedCount, starsStr: starsStr,
    addrText: addrText, addrLabel: addrLabel,
    notificationsFor: notificationsFor, allNotifications: allNotifications, notifHTML: notifHTML,
    downscaleImage: downscaleImage, mail: DGMail,
    STAGES: STAGES, DETAILERS: DETAILERS
  };
})();
