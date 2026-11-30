/* Driveway Gleam — shared booking details card (v6).
   ONE premium details card for a booking object, used on the booking
   confirmation (book.html), the client track page (track.html) and the
   detailer job view (worker.html) so the details look identical everywhere.
   All values come from the stored booking object — nothing is invented:
   package base prices are the site's own locked prices, add-on prices are
   read back out of the stored add-on labels, and the size fee is whatever
   remains of the locked total. */
(function(){
  var PKG = {
    'Essential Shine': {key:'essential', base:99,  meta:'About 1 hour',
      photo:'https://images.pexels.com/photos/5693659/pexels-photo-5693659.jpeg?auto=compress&cs=tinysrgb&w=800',
      icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2c3.4 4.1 5.8 7.1 5.8 9.9a5.8 5.8 0 0 1-11.6 0c0-2.8 2.4-5.8 5.8-9.9z"/><path d="M9.3 13.6a2.9 2.9 0 0 0 2.1 3.1"/></svg>'},
    'Full Gleam': {key:'full', base:199, meta:'About 2–3 hours',
      photo:'https://images.pexels.com/photos/6873180/pexels-photo-6873180.jpeg?auto=compress&cs=tinysrgb&w=800',
      icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4.5 12.8 9.3 17.6 11l-4.8 1.8L11 17.6l-1.8-4.8L4.4 11l4.8-1.7z"/><path d="M18.4 15.6l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z"/></svg>'},
    'Premium Gleam': {key:'premium', base:299, meta:'About 3–4 hours',
      photo:'https://images.pexels.com/photos/6872582/pexels-photo-6872582.jpeg?auto=compress&cs=tinysrgb&w=800',
      icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.5h10L19.5 9 12 19.5 4.5 9z"/><path d="M4.5 9h15"/><path d="M9.2 9 12 19.5 14.8 9"/><path d="M7 4.5 9.2 9l2.8-4.5L14.8 9 17 4.5"/></svg>'}
  };
  var KEY2NAME = {'essential':'Essential Shine', 'full':'Full Gleam', 'premium':'Premium Gleam'};
  var DET = {
    'Maya':  {img:'6872144',  area:'Katy · Cypress · Energy Corridor'},
    'Andre': {img:'6872176',  area:'Sugar Land · Missouri City · Pearland'},
    'Luis':  {img:'31390691', area:'Spring · The Woodlands · Humble'}
  };
  var STAGES = ['Booked','Detailer assigned','On the way','Detailing in progress','After-photos ready','You approve','Done — payment released'];
  var ICO = {
    car:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.2 11 6.9 6.8a2 2 0 0 1 1.9-1.3h6.4a2 2 0 0 1 1.9 1.3L18.8 11"/><path d="M3.5 11h17v4.5h-2"/><path d="M3.5 15.5h2"/><circle cx="7.5" cy="16.8" r="1.9"/><circle cx="16.5" cy="16.8" r="1.9"/><path d="M9.4 16.8h5.2"/></svg>',
    plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
    user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 19.5c1.2-3.2 3.9-4.8 7-4.8s5.8 1.6 7 4.8"/></svg>',
    shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z"/><path d="m9 11.5 2 2 4-4.5"/></svg>',
    cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    hash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4 7.5 20M16.5 4l-2 16M4.8 9h15.5M4 15h15.5"/></svg>',
    lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>'
  };
  var LOGO_MINI = '<svg width="24" height="24" viewBox="0 0 48 48" fill="none" aria-hidden="true"><g fill="#C9A24B"><path d="M5 33v-2.6c0-1.7 1.2-2.9 3.2-3.5l5.8-1.4c3.2-4.6 7.4-7.2 12.5-7.2 5.1 0 8.9 2.5 12.1 7l3.4 1.4c2 .6 3 2 3 3.7V33c0 .8-.7 1.5-1.5 1.5h-3.1a5.6 5.6 0 0 0-11.2 0H19.3a5.6 5.6 0 0 0-11.2 0H6.5C5.7 34.5 5 33.8 5 33Z"/><circle cx="13.7" cy="34.5" r="3.5"/><circle cx="35.9" cy="34.5" r="3.5"/><path d="M38.5 2.5 39.9 6.6 44 8l-4.1 1.4-1.4 4.1-1.4-4.1L33 8l4.1-1.4Z"/></g></svg>';

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function pkgOf(bk){ return PKG[bk.pkg] || PKG['Full Gleam']; }
  function keyOf(bk){ return pkgOf(bk).key; }
  function parseAddon(str){
    var m = /^(.*?)\s*\(\+\$(\d+)\)\s*$/.exec(String(str || ''));
    if(m) return {name:m[1], price:parseInt(m[2], 10)};
    return {name:String(str || ''), price:0};
  }
  function pay80(total){ return '$' + (Math.round(total * 80) / 100).toFixed(2); }

  function row(icon, label, valueHTML){
    return '<div class="bkrow"><span class="bkrow__ic">' + icon + '</span>' +
      '<span class="bkrow__tx"><small>' + esc(label) + '</small><b>' + valueHTML + '</b></span></div>';
  }

  /* opts: {worker:true} adds the Client row + "Your pay (80%)" line +
     a status pill. Cancelled bookings always get a Cancelled pill. */
  function html(bk, opts){
    opts = opts || {};
    var p = pkgOf(bk);
    var addons = (bk.addons || []).map(parseAddon);
    var addonsSum = addons.reduce(function(s, a){ return s + a.price; }, 0);
    var sizeFee = bk.total - p.base - addonsSum;
    var sizeOk = sizeFee >= 0 && sizeFee <= 60;

    var h = '<div class="bkcard bkcard--' + p.key + '">';
    /* — Top block — */
    h += '<div class="bkcard__top">' +
      '<img class="bkcard__photo" src="' + p.photo + '" alt="' + esc(bk.pkg) + ' detailing" loading="lazy">' +
      '<div class="bkcard__id"><span class="bkcard__chip">' + p.icon + esc(bk.pkg) + '</span>' +
      '<p class="bkcard__meta">' + esc(p.meta) + ' · at your home</p></div>' +
      '<div class="bkcard__amt"><small>Total</small><b>$' + bk.total + '</b></div></div>';

    if(bk.cancelled){
      h += '<div class="bkcard__statusrow"><span class="status-pill status-pill--cancelled">Cancelled</span></div>';
    } else if(opts.worker){
      h += '<div class="bkcard__statusrow"><span class="status-pill">' + esc(STAGES[bk.status || 0] || 'Booked') + '</span></div>';
    }

    /* — Your Gleam — */
    h += '<div class="bkcard__sec"><h4>Your Gleam</h4>';
    h += row(ICO.car, 'Vehicle', esc(bk.size));
    if(addons.length){
      addons.forEach(function(a){
        h += row(ICO.plus, 'Add-on', esc(a.name) + ' <span class="bkrow__price">+$' + a.price + '</span>');
      });
    } else {
      h += row(ICO.plus, 'Add-ons', 'None');
    }
    var d = DET[bk.detailer];
    if(d){
      h += row(ICO.user, 'Detailer',
        '<span class="bkrow__who"><img src="https://images.pexels.com/photos/' + d.img + '/pexels-photo-' + d.img + '.jpeg?auto=compress&cs=tinysrgb&w=400" alt="' + esc(bk.detailer) + ', your detailer" loading="lazy">' +
        esc(bk.detailer) + ' · ✓ ID Verified</span><small class="bkrow__sub">' + esc(d.area) + '</small>');
    } else {
      h += row(ICO.shield, 'Detailer',
        '<span class="bkrow__who"><span class="bkrow__ph">' + LOGO_MINI + '</span>First available verified detailer</span><small class="bkrow__sub">Name and photo by text the day before</small>');
    }
    h += '</div>';

    /* — When & Where — */
    h += '<div class="bkcard__sec"><h4>When &amp; Where</h4>';
    h += row(ICO.cal, 'Date & arrival window', esc(bk.date) + '<small class="bkrow__sub">' + esc(bk.window) + '</small>');
    h += row(ICO.pin, 'Address', esc(bk.address));
    h += row(ICO.hash, 'ZIP', esc(bk.zip));
    if(bk.name) h += row(ICO.user, opts.worker ? 'Client' : 'Name', esc(bk.name));
    h += '</div>';

    /* — Price — */
    h += '<div class="bkcard__sec bkcard__sec--price"><h4>Price</h4><dl class="bkprice">';
    h += '<div><dt>' + esc(bk.pkg) + '</dt><dd>$' + p.base + '</dd></div>';
    if(sizeOk){
      h += '<div><dt>' + esc(bk.size) + ' size</dt><dd>' + (sizeFee ? '+$' + sizeFee : 'Included') + '</dd></div>';
    }
    addons.forEach(function(a){
      h += '<div><dt>' + esc(a.name) + '</dt><dd>+$' + a.price + '</dd></div>';
    });
    if(opts.worker){
      h += '<div class="bkprice__pay"><dt>Your pay (80%)</dt><dd>' + pay80(bk.total) + '</dd></div>';
    }
    h += '</dl><div class="bkcard__totalrow"><span class="bkcard__tlabel">Total</span>' +
      '<span class="bkcard__tamt">$' + bk.total + '</span>' +
      '<span class="lockpill">' + ICO.lock + 'Price locked</span></div></div>';

    h += '</div>';
    return h;
  }

  window.DGCard = { html: html, esc: esc, keyOf: keyOf, nameOfKey: function(k){ return KEY2NAME[k] || 'Full Gleam'; }, stages: STAGES };
})();
