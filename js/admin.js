/* The owner page. Three screens:
     Enquiries: every enquiry under the stage it is in, with one button to move it forward.
     Map:       where the open enquiries and orders are, for planning deliveries.
     Prices:    the owner's own prices. A change here shows in the shop straight away. */
(function () {
  var ui = MAK.ui, esc = ui.esc, I = ui.icon, shop = MAK.shop, core = MAK.core, rupees = MAK.rupees, store = MAK.store;
  var app = document.getElementById('app');
  var $ = function (id) { return document.getElementById(id); };

  var pin = ui.storeGet('mak.pin', '');
  var sound = ui.storeGet('mak.sound', true);
  var list = [];                 // every enquiry, newest first
  var known = null;              // ids already seen, to spot new arrivals
  var fresh = {};                // ids to flash in the list
  var screen = 'enquiries', tab = 'new', showClosed = false, q = '', sel = null;
  var timer = null, miniMap = null, bigMap = null, mapStages = { new: true, contacted: true, confirmed: true }, storeMode = '';
  var priceCat = MAK.categories[0].id;

  var COLS = MAK.stages.map(function (s) { return { id: s.id, label: s.label }; }).concat([{ id: 'closed', label: 'Closed' }]);
  var HINT = {
    new: 'Tap after you have called or messaged the customer.',
    contacted: 'Tap once the customer agrees to the order.',
    confirmed: 'Tap once the furniture has reached the customer.'
  };
  var EMPTY = {
    new: 'No new enquiries. New ones show up here on their own.',
    contacted: 'Nobody is waiting on a decision.',
    confirmed: 'No orders waiting for delivery.',
    delivered: 'Delivered orders are listed here.',
    closed: 'Enquiries that did not become an order are listed here.'
  };
  var STAGE_COLOR = { new: '#fbce35', contacted: '#15203a', confirmed: '#11774a', delivered: '#8a94ad', closed: '#8a94ad' };
  var stageIdx = function (id) { for (var i = 0; i < MAK.stages.length; i++) if (MAK.stages[i].id === id) return i; return -1; };
  var stageLabel = function (id) { return id === 'closed' ? 'Closed' : MAK.stages[stageIdx(id)].label; };
  var byId = function (id) { return list.filter(function (e) { return e.id === id; })[0]; };
  var pillClass = function (s) { return s === 'new' ? 'new' : s === 'closed' ? 'closed' : s === 'delivered' || s === 'confirmed' ? 'ok' : ''; };
  var area = function (e) { return e.location.address || 'Pin on the map'; };
  var cleanName = function (n) { return String(n).replace(/\s*\(sample\)\s*$/, ''); };
  var worth = function (e) { return e.finalPrice != null ? e.finalPrice : e.total; };
  var trackLink = function (e) {
    return location.protocol === 'file:' ? '' : location.origin + location.pathname.replace(/admin(\.html)?$/, '') + '#/track/' + e.id + '/' + e.key;
  };
  function itemLines(e) {
    return e.items.map(function (i, n) {
      return (n + 1) + '. ' + i.name + ' (' + i.code + '), ' + i.sizeLabel + ', ' + i.materialName + (i.qty > 1 ? ' × ' + i.qty : '');
    });
  }
  function waHello(e) {                      // first message to the customer
    var first = e.items[0], link = trackLink(e);
    var text = 'Hello ' + cleanName(e.customer.name) + ', this is ' + shop.name + '. Thank you for your enquiry ' + e.id +
      ' for the ' + first.name + (e.items.length > 1 ? ' and ' + (e.items.length - 1) + ' more' : '') + '.' +
      (link ? '\nYou can follow your enquiry here: ' + link : '');
    return core.whatsappLink('91' + e.customer.phone, text);
  }
  function waQuote(e) {                      // the price, written out, ready to send
    var L = ['Hello ' + cleanName(e.customer.name) + ', this is ' + shop.name + ' about your enquiry ' + e.id + '.', ''].concat(itemLines(e));
    L.push('', (e.finalPrice != null ? 'Final price: ' : 'Price: ') + rupees(worth(e)));
    var where = [e.location.landmark, e.location.address].filter(Boolean).join(', ');
    if (where) L.push('Delivery to: ' + where);
    L.push('', 'Shall we confirm the order?');
    return core.whatsappLink('91' + e.customer.phone, L.join('\n'));
  }
  function waDelivery(e) {                   // everything the delivery person needs; the owner picks who gets it
    var L = ['Delivery for ' + shop.name, e.id + ', ' + cleanName(e.customer.name) + ', ' + ui.phone(e.customer.phone), ''].concat(itemLines(e));
    var where = [e.location.landmark, e.location.address].filter(Boolean).join(', ');
    L.push('', 'Address: ' + (where || 'see the map'), 'Map: ' + core.mapsLink(e.location), 'Price: ' + rupees(worth(e)));
    return 'https://wa.me/?text=' + encodeURIComponent(L.join('\n'));
  }

  /* ---------- a short sound when an enquiry arrives ---------- */
  var actx = null;
  function ding() {
    if (!sound) return;
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      actx = actx || new C();
      [880, 1320].forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.16;
        o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        o.start(t); o.stop(t + 0.34);
      });
    } catch (e) { /* no sound on this device */ }
  }

  /* ---------- login ---------- */
  function viewLogin(msg) {
    stop();
    document.title = 'Owner login | ' + shop.name;
    app.innerHTML = '<main class="login"><form id="pinForm" novalidate>' +
      '<span class="sticker lg"><b>MAK</b></span>' +
      '<div><h1 class="h1">Shop owner login</h1><p class="muted" style="margin-top:8px">Enter your PIN to see customer enquiries.</p></div>' +
      '<input class="input" id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" aria-label="PIN">' +
      '<p class="err" id="pinErr"' + (msg ? '' : ' hidden') + '>' + esc(msg || '') + '</p>' +
      '<button type="submit" class="btn block">Open enquiries</button>' +
      '<p class="muted small">Prototype PIN: ' + esc(shop.demoPin) + '</p>' +
      '<a class="linkbtn muted small" href="index.html">Go to the shop</a>' +
      '</form></main>';
    $('pin').focus();
    $('pinForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = $('pin').value.trim();
      if (!v) { $('pinErr').textContent = 'Enter your PIN.'; $('pinErr').hidden = false; return; }
      store.login(v).then(function () {
        pin = v; ui.storeSet('mak.pin', pin); start();
      }).catch(function (e) {
        $('pinErr').textContent = e.status === 401 ? 'Wrong PIN. Try again.' : e.message;
        $('pinErr').hidden = false; $('pin').select();
      });
    });
  }
  function lock() { pin = ''; ui.storeSet('mak.pin', ''); known = null; list = []; viewLogin(); }

  /* ---------- shell ---------- */
  function shell() {
    app.innerHTML = '<header class="atop"><div class="wrap">' +
      '<a class="brand" href="#/"><span class="sticker"><b>MAK</b></span><span class="lbl-wide">Owner</span></a>' +
      '<nav class="anav" id="anav" aria-label="Screens">' +
        '<a href="#/" data-screen="enquiries">' + I.board + '<span>Enquiries</span><i class="badge" id="newBadge" hidden></i></a>' +
        '<a href="#/map" data-screen="map">' + I.map + '<span>Map</span></a>' +
        '<a href="#/prices" data-screen="prices">' + I.tag + '<span>Prices</span></a>' +
      '</nav>' +
      '<button type="button" class="abtn" id="soundBtn"></button>' +
      '<a class="abtn" href="index.html" target="_blank" rel="noopener" aria-label="Open the shop">' + I.eye + '<span class="lbl-xl">Shop</span></a>' +
      '<button type="button" class="abtn" id="lockBtn" aria-label="Lock this page">' + I.lock + '<span class="lbl-xl">Lock</span></button>' +
      '</div></header>' +
      '<main><div class="wrap" id="screen"></div></main>' +
      '<div class="drawer-bg" id="drawerBg" hidden></div><aside class="drawer" id="drawer" hidden aria-label="Enquiry"></aside>';
    paintSound();
  }
  function paintSound() {
    var b = $('soundBtn'); if (!b) return;
    b.innerHTML = I.bell + '<span class="lbl-xl">' + (sound ? 'Sound on' : 'Sound off') + '</span>';
    b.setAttribute('aria-pressed', sound ? 'true' : 'false');
    b.setAttribute('aria-label', sound ? 'Sound for new enquiries is on' : 'Sound for new enquiries is off');
    b.classList.toggle('off', !sound);
  }
  function paintNav() {
    var nav = $('anav'); if (!nav) return;
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) { a.classList.toggle('on', a.dataset.screen === screen); });
    var n = list.filter(function (e) { return e.stage === 'new'; }).length;
    $('newBadge').hidden = !n; $('newBadge').textContent = n;
    document.title = (n ? '(' + n + ') ' : '') + 'Enquiries | ' + shop.name;
  }

  /* ---------- enquiries screen ---------- */
  function matches(e) {
    if (!q) return true;
    var qd = q.replace(/\D/g, '');
    return e.customer.name.toLowerCase().indexOf(q) >= 0 || e.id.toLowerCase().indexOf(q) >= 0 ||
      (qd.length >= 3 && (e.customer.phone.indexOf(qd) >= 0 || e.id.indexOf(qd) >= 0));
  }
  function ecard(e) {
    var first = e.items[0], more = e.items.length - 1, idx = stageIdx(e.stage);
    var next = idx >= 0 ? MAK.stages[idx].next : null, d = MAK.design(first.code);
    return '<article class="ecard' + (e.id === sel ? ' on' : '') + (fresh[e.id] ? ' fresh' : '') + '" data-id="' + e.id + '">' +
      '<a class="ecard-main" href="#/e/' + e.id + '">' +
        (d ? ui.stage(d, { alt: '' }) : '<div class="stage"></div>') +
        '<div class="ecard-txt"><div class="ecard-top"><span class="ecard-name">' + esc(e.customer.name) + '</span><span class="muted small">' + ui.ago(e.createdAt) + '</span></div>' +
          '<div class="ecard-what">' + esc(first.name) + (first.qty > 1 ? ' × ' + first.qty : '') + (more > 0 ? ' and ' + more + ' more' : '') + '</div>' +
          '<div class="muted small ecard-area">' + esc(area(e)) + '</div>' +
          '<div class="ecard-price">' + ui.sticker(worth(e)) + (e.finalPrice != null ? '<span class="muted small">final price</span>' : '') +
            (e.stage === 'closed' && e.closeReason ? '<span class="muted small">' + esc(e.closeReason) + '</span>' : '') + '</div></div>' +
      '</a>' +
      '<div class="ecard-foot">' +
        '<a class="iconbtn sq" href="tel:+91' + e.customer.phone + '" aria-label="Call ' + esc(e.customer.name) + '">' + I.phone + '</a>' +
        '<a class="iconbtn sq wa" href="' + waHello(e) + '" target="_blank" rel="noopener" aria-label="WhatsApp ' + esc(e.customer.name) + '">' + I.wa + '</a>' +
        (next ? '<button type="button" class="btn sm" data-next="' + e.id + '">' + esc(next) + '</button>'
          : e.stage === 'closed' ? '<button type="button" class="btn sm line" data-reopen="' + e.id + '">Reopen</button>'
          : '<a class="btn sm soft" href="#/e/' + e.id + '">View</a>') +
      '</div></article>';
  }
  function figures() {
    var by = function (s) { return list.filter(function (e) { return e.stage === s; }); };
    var sum = function (a) { return a.reduce(function (t, e) { return t + worth(e); }, 0); };
    var talks = by('new').concat(by('contacted')), conf = by('confirmed');
    var since = Date.now() - 30 * 24 * 3600 * 1000;
    var done = by('delivered').filter(function (e) { return e.history.some(function (h) { return h.stage === 'delivered' && h.at >= since; }); });
    var n = by('new').length;
    return '<div class="fig' + (n ? ' hot' : '') + '"><span class="fig-l">Waiting for your call</span><b>' + n + '</b><span class="fig-s">' + (n === 1 ? 'new enquiry' : 'new enquiries') + '</span></div>' +
      '<div class="fig"><span class="fig-l">Not yet confirmed</span><b>' + rupees(sum(talks)) + '</b><span class="fig-s">' + talks.length + (talks.length === 1 ? ' enquiry' : ' enquiries') + ', new and contacted</span></div>' +
      '<div class="fig"><span class="fig-l">Orders to deliver</span><b>' + conf.length + '</b><span class="fig-s">' + (conf.length ? 'worth ' + rupees(sum(conf)) : 'none waiting') + '</span></div>' +
      '<div class="fig"><span class="fig-l">Delivered in the last 30 days</span><b>' + rupees(sum(done)) + '</b><span class="fig-s">' + done.length + (done.length === 1 ? ' order' : ' orders') + '</span></div>';
  }
  function viewEnquiries() {
    $('screen').innerHTML = '<div class="figs" id="figs"></div>' +
      '<div class="atools">' +
        '<div class="search">' + I.search + '<input class="input" id="q" type="search" placeholder="Search name, mobile or enquiry number" autocomplete="off" aria-label="Search enquiries" value="' + esc(q) + '"></div>' +
        '<button type="button" class="chip only-wide" id="closedBtn"></button>' +
      '</div>' +
      '<div class="filters only-narrow" id="tabs" role="tablist" aria-label="Stage"></div>' +
      '<div id="sampleNote"></div>' +
      '<div class="board" id="board"></div>' +
      '<p class="muted small" id="modeNote" style="margin-top:16px"></p>';
    $('q').addEventListener('input', function () { q = $('q').value.trim().toLowerCase(); renderEnquiries(); });
    renderEnquiries();
  }
  function renderEnquiries() {
    if (!$('board')) return;
    var counts = {};
    list.forEach(function (e) { counts[e.stage] = (counts[e.stage] || 0) + 1; });
    $('figs').innerHTML = figures();
    $('tabs').innerHTML = COLS.map(function (t) {
      return '<button type="button" class="chip' + (t.id === 'new' && counts.new ? ' hot' : '') + '" role="tab" data-tab="' + t.id + '" aria-pressed="' + (tab === t.id ? 'true' : 'false') + '">' +
        esc(t.label) + '<span class="n">' + (counts[t.id] || 0) + '</span></button>';
    }).join('');
    $('closedBtn').textContent = (showClosed ? 'Hide closed' : 'Show closed') + ' (' + (counts.closed || 0) + ')';
    $('closedBtn').setAttribute('aria-pressed', showClosed ? 'true' : 'false');
    var board = $('board');
    board.setAttribute('data-tab', tab);
    board.classList.toggle('with-closed', showClosed);
    board.innerHTML = COLS.map(function (c) {
      var rows = list.filter(function (e) { return e.stage === c.id && matches(e); });
      return '<section class="col" data-stage="' + c.id + '"><h2 class="col-h"><span class="dotc" style="background:' + STAGE_COLOR[c.id] + '"></span>' + esc(c.label) +
        '<span class="n">' + rows.length + '</span></h2>' +
        (rows.length ? rows.map(ecard).join('') : '<p class="none">' + (q ? 'No match here.' : EMPTY[c.id]) + '</p>') + '</section>';
    }).join('');
    var samples = list.filter(function (e) { return e.sample; }).length;
    $('sampleNote').innerHTML = samples
      ? '<p class="sample-note">Enquiries marked (sample) are examples that show how this page works. <button type="button" class="linkbtn" id="rmSamples">Remove the samples</button></p>' : '';
    $('modeNote').textContent = storeMode === 'local'
      ? 'Demo mode: this page was opened without the server, so enquiries are kept in this browser only.' : '';
    fresh = {};
  }

  /* ---------- map screen ---------- */
  function pinIcon(stage, n) {
    return L.divIcon({ className: '', iconSize: [34, 44], iconAnchor: [17, 44], popupAnchor: [0, -40],
      html: '<svg viewBox="0 0 40 52" width="34" height="44"><path d="M20 51C20 51 38 33 38 19A18 18 0 1 0 2 19C2 33 20 51 20 51Z" fill="' + STAGE_COLOR[stage] + '" stroke="#fff" stroke-width="2.5"/>' +
        '<text x="20" y="25" text-anchor="middle" font-size="16" font-weight="800" font-family="Anek Latin, sans-serif" fill="' + (stage === 'new' ? '#15203a' : '#fff') + '">' + n + '</text></svg>' });
  }
  function viewMap() {
    $('screen').innerHTML = '<div class="ahead"><h1 class="h2">Where the enquiries are</h1>' +
      '<p class="muted">Each pin is the spot the customer marked for delivery. The number is how many pieces of furniture. Tap a pin to open the enquiry.</p></div>' +
      '<div class="filters" id="mapStages"></div><div class="bigmap" id="bigmap"></div><p class="muted small" id="mapNote" style="margin-top:10px"></p>';
    if (!MAK.geo.available()) { $('bigmap').innerHTML = '<p class="none">The map could not load. Check the internet connection.</p>'; return; }
    bigMap = L.map($('bigmap'), { zoomControl: true, attributionControl: true }).setView(shop.mapCenter, 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(bigMap);
    bigMap.attributionControl.setPrefix(false);
    bigMap._pins = L.layerGroup().addTo(bigMap);
    bigMap._fitted = false;
    renderMap();
  }
  function renderMap() {
    if (!bigMap || !$('mapStages')) return;
    var counts = {}; list.forEach(function (e) { counts[e.stage] = (counts[e.stage] || 0) + 1; });
    $('mapStages').innerHTML = MAK.stages.map(function (s) {
      return '<button type="button" class="chip" data-mapstage="' + s.id + '" aria-pressed="' + (mapStages[s.id] ? 'true' : 'false') + '">' +
        '<span class="dotc" style="background:' + STAGE_COLOR[s.id] + '"></span>' + esc(s.label) + '<span class="n">' + (counts[s.id] || 0) + '</span></button>';
    }).join('');
    bigMap._pins.clearLayers();
    var pts = [];
    list.filter(function (e) { return mapStages[e.stage]; }).forEach(function (e) {
      var qty = e.items.reduce(function (n, i) { return n + i.qty; }, 0);
      var m = L.marker([e.location.lat, e.location.lng], { icon: pinIcon(e.stage, qty), title: e.customer.name });
      m.bindPopup('<div class="mappop"><b>' + esc(e.customer.name) + '</b><span>' + esc(stageLabel(e.stage)) + ', ' + rupees(worth(e)) + '</span>' +
        '<span>' + esc(e.items[0].name) + (e.items.length > 1 ? ' and ' + (e.items.length - 1) + ' more' : '') + '</span>' +
        '<a class="btn sm" href="#/map/e/' + e.id + '">Open enquiry</a></div>', { closeButton: false, minWidth: 190 });
      m.addTo(bigMap._pins); pts.push([e.location.lat, e.location.lng]);
    });
    if (pts.length && !bigMap._fitted) { bigMap.fitBounds(pts, { padding: [50, 50], maxZoom: 14 }); bigMap._fitted = true; }
    $('mapNote').textContent = pts.length ? '' : 'No enquiries in the stages you have switched on.';
  }

  /* ---------- prices screen ---------- */
  function viewPrices() {
    $('screen').innerHTML = '<div class="ahead"><h1 class="h2">Your prices</h1>' +
      '<p class="muted">Change a price and the shop shows it straight away. Customers always see the lowest price of a design first.</p></div>' +
      '<section class="panel"><h2 class="h3">Extra cost of each material</h2>' +
        '<p class="muted small">The price you type for a design is for its first material. The others cost this much more.</p><div id="factors"></div></section>' +
      '<div class="filters" id="pcats" style="margin-top:18px"></div><div id="pnote"></div><div class="prows" id="prows"></div>';
    renderPrices();
  }
  function renderPrices() {
    if (!$('prows')) return;
    var FAM = { wood: 'Wooden furniture', sofa: 'Sofas' };
    $('factors').innerHTML = Object.keys(MAK.materials).map(function (f) {
      var mats = MAK.materials[f];
      return '<div class="frow"><b>' + FAM[f] + '</b>' + mats.slice(1).map(function (m) {
        return '<label class="fcell"><span>' + esc(m.name) + ' costs</span><span class="pct"><input class="input" inputmode="numeric" maxlength="3" data-factor="' + f + ':' + m.id + '" value="' + Math.round((m.factor - 1) * 100) + '" aria-label="' + esc(m.name) + ' extra cost in percent"><i>%</i></span>' +
          '<span>more than ' + esc(mats[0].name.toLowerCase()) + '</span></label>';
      }).join('') + '</div>';
    }).join('');
    $('pcats').innerHTML = MAK.categories.map(function (c) {
      return '<button type="button" class="chip" data-pcat="' + c.id + '" aria-pressed="' + (c.id === priceCat ? 'true' : 'false') + '">' + esc(c.name) + '</button>';
    }).join('');
    var c = MAK.cat(priceCat), rows = MAK.designsIn(priceCat, true);
    var touched = rows.some(function (d) { return MAK.overrides.prices[d.code]; });
    $('pnote').innerHTML = c.priced === 'sample' && !touched
      ? '<p class="sample-note">These are sample prices. The photos you gave for ' + esc(c.name.toLowerCase()) + ' had no price on them, so type your own here.</p>' : '';
    $('prows').innerHTML = rows.map(function (d) {
      return '<div class="prow' + (d.hidden ? ' is-hidden' : '') + '">' + ui.stage(d, { alt: '' }) +
        '<div class="prow-name"><b>' + esc(d.name) + '</b><span class="muted small">' + d.code + (d.hidden ? ', hidden from the shop' : '') + '</span></div>' +
        '<div class="prow-prices">' + d.sizes.map(function (s) {
          return '<label class="pcell"><span>' + esc(s.label) + '</span><span class="rs"><i>₹</i><input class="input" inputmode="numeric" maxlength="7" data-price="' + d.code + ':' + s.id + '" value="' + s.price + '" aria-label="' + esc(d.name + ', ' + s.label) + ' price"></span></label>';
        }).join('') + '</div>' +
        '<button type="button" class="iconbtn" data-hide="' + d.code + '" aria-pressed="' + (d.hidden ? 'true' : 'false') + '">' + (d.hidden ? I.eyeOff + '<span>Show in shop</span>' : I.eye + '<span>Hide</span>') + '</button>' +
        '</div>';
    }).join('');
  }
  function saveOverrides(o, msg) {
    return store.saveCatalog(o, pin).then(function () { ui.toast(msg || 'Saved. The shop now shows this.'); }).catch(fail);
  }
  function copyOverrides() { return JSON.parse(JSON.stringify(MAK.overrides)); }
  function onPriceChange(inp) {
    var raw = inp.value.replace(/\D/g, ''), o = copyOverrides();
    if (inp.dataset.price) {
      var bits = inp.dataset.price.split(':'), d = MAK.design(bits[0]), n = Number(raw);
      var size = d.sizes.filter(function (s) { return s.id === bits[1]; })[0];
      if (!raw || n < 500 || n > 1000000) { ui.toast('Type a price between ₹500 and ₹10,00,000.'); inp.value = size.price; return; }
      if (n === size.price) { inp.value = n; return; }
      (o.prices[d.code] = o.prices[d.code] || {})[bits[1]] = n;
      if (n === MAK.basePrices.prices[d.code][bits[1]]) delete o.prices[d.code][bits[1]];
      saveOverrides(o, d.name + ', ' + size.label + ' is now ' + rupees(n) + ' in the shop.').then(renderPrices);
    } else {
      var fb = inp.dataset.factor.split(':'), pct = Number(raw);
      var mat = MAK.materials[fb[0]].filter(function (m) { return m.id === fb[1]; })[0];
      if (raw === '' || pct < 0 || pct > 400) { ui.toast('Type a number from 0 to 400.'); inp.value = Math.round((mat.factor - 1) * 100); return; }
      if (Math.round((mat.factor - 1) * 100) === pct) return;
      (o.factors[fb[0]] = o.factors[fb[0]] || {})[fb[1]] = 1 + pct / 100;
      saveOverrides(o, mat.name + ' now costs ' + pct + '% more in the shop.').then(renderPrices);
    }
  }
  function toggleHidden(code) {
    var o = copyOverrides(), d = MAK.design(code);
    if (o.hidden[code]) delete o.hidden[code]; else o.hidden[code] = true;
    saveOverrides(o, o.hidden[code] ? d.name + ' is hidden from the shop.' : d.name + ' is back in the shop.').then(renderPrices);
  }

  /* ---------- one enquiry (the drawer) ---------- */
  function timeline(e) {
    var cur = e.stage === 'closed' ? stageIdx(core.stageBeforeClose(e)) : stageIdx(e.stage);
    var at = {};
    e.history.forEach(function (h) { at[h.stage] = h.at; });
    var rows = MAK.stages.map(function (s, i) {
      var done = i <= cur;
      return '<li class="' + (done ? 'done' : 'todo') + '"><span class="dot">' + I.check + '</span><div><b>' + esc(done ? s.done : s.label) + '</b>' +
        (done && at[s.id] ? '<span class="muted small">' + ui.dateTime(at[s.id]) + '</span>' : '') + '</div></li>';
    });
    if (e.stage === 'closed') {
      rows = rows.slice(0, cur + 1);
      rows.push('<li class="shut"><span class="dot">' + I.x + '</span><div><b>Closed' + (e.closeReason ? ': ' + esc(e.closeReason) : '') + '</b>' +
        '<span class="muted small">' + ui.dateTime(at.closed) + '</span></div></li>');
    }
    return '<ol class="progress">' + rows.join('') + '</ol>';
  }
  function renderDetail() {
    var el = $('drawer'); if (!el) return;
    if (miniMap) { miniMap.remove(); miniMap = null; }
    var e = sel ? byId(sel) : null;
    el.hidden = $('drawerBg').hidden = !sel;
    document.body.classList.toggle('drawer-open', !!sel);
    if (!sel) { el.innerHTML = ''; return; }
    var backHref = screen === 'map' ? '#/map' : '#/';
    if (!e) {
      el.innerHTML = '<div class="drawer-top"><a class="back" href="' + backHref + '">' + I.back + '<span>Back</span></a></div><p class="none">This enquiry was not found.</p>';
      return;
    }
    var idx = stageIdx(e.stage), next = idx >= 0 ? MAK.stages[idx].next : null;
    var action = next
      ? '<button type="button" class="btn block" data-next="' + e.id + '">' + esc(next) + '</button><p class="muted small">' + HINT[e.stage] + '</p>'
      : e.stage === 'closed'
        ? '<div class="closedbox">Closed' + (e.closeReason ? ': ' + esc(e.closeReason) : '') + '</div><button type="button" class="btn line block" data-reopen="' + e.id + '">Reopen enquiry</button>'
        : '<div class="donebox">Delivered. Nothing more to do.</div>';
    var closer = (e.stage !== 'closed' && e.stage !== 'delivered')
      ? '<details class="closer"><summary>Close without an order</summary><p class="muted small">Why is it closing?</p><div class="reasons">' +
          MAK.closeReasons.map(function (r) { return '<button type="button" class="chip" data-close="' + esc(r) + '">' + esc(r) + '</button>'; }).join('') +
        '</div></details>' : '';

    el.innerHTML = '<div class="drawer-top"><a class="back" href="' + backHref + '">' + I.back + '<span>' + (screen === 'map' ? 'Map' : 'All enquiries') + '</span></a>' +
        '<a class="iconbtn sq" href="' + backHref + '" aria-label="Close">' + I.x + '</a></div>' +
      '<div class="detail">' +
      '<div class="panel"><div class="d-head">' +
          '<div class="row"><h1 class="h2">' + esc(e.customer.name) + '</h1><span class="pill ' + pillClass(e.stage) + '">' + esc(stageLabel(e.stage)) + '</span></div>' +
          '<p class="muted">' + e.id + ', sent ' + ui.ago(e.createdAt) + (e.source === 'whatsapp' ? ' on WhatsApp' : ' from the website') + '</p></div>' +
        '<div class="two">' +
          '<a class="btn line" href="tel:+91' + e.customer.phone + '">' + I.phone + ui.phone(e.customer.phone) + '</a>' +
          '<a class="btn wa" href="' + waHello(e) + '" target="_blank" rel="noopener">' + I.wa + 'WhatsApp</a></div>' +
        action + closer + '</div>' +

      '<div class="panel"><h2 class="h3">What they want</h2>' +
        e.items.map(function (it) {
          var d = MAK.design(it.code);
          return '<div class="item">' + (d ? ui.stage(d, { alt: '' }) : '<div class="stage"></div>') + '<div>' +
            '<div class="item-top"><span class="item-name">' + esc(it.name) + (it.qty > 1 ? ' × ' + it.qty : '') + '</span>' +
              '<span class="item-price">' + rupees(it.unitPrice * it.qty) + '</span></div>' +
            '<div class="muted small">' + esc(it.sizeLabel) + ', ' + esc(it.materialName.toLowerCase()) + '</div><div class="muted small">Design ' + it.code +
              (it.qty > 1 ? ', ' + rupees(it.unitPrice) + ' each' : '') + '</div></div></div>';
        }).join('') +
        '<div class="totalrow"><span class="lbl">Price shown to the customer</span>' + ui.sticker(e.total, { cls: 'lg' }) + '</div>' +
        (e.note ? '<div class="quote"><b>Customer wrote</b>' + esc(e.note) + '</div>' : '') +
      '</div>' +

      '<div class="panel"><h2 class="h3">Price and notes</h2>' +
        '<div class="field" id="fPrice"><label for="fprice">Final price agreed <span>(optional)</span></label>' +
          '<div class="phone"><span class="pre">₹</span><input class="input" id="fprice" inputmode="numeric" maxlength="9" autocomplete="off" value="' + (e.finalPrice != null ? e.finalPrice : '') + '"></div></div>' +
        '<div class="field"><label for="vnote">Your notes <span>(only you see these)</span></label>' +
          '<textarea class="input" id="vnote" maxlength="1000" placeholder="What you discussed, delivery day, advance paid">' + esc(e.vendorNote || '') + '</textarea></div>' +
        '<span class="saved" id="savedMsg" aria-live="polite"></span>' +
        '<a class="btn soft block" id="quoteBtn" href="' + waQuote(e) + '" target="_blank" rel="noopener">' + I.wa + 'Send the price on WhatsApp</a>' +
      '</div>' +

      '<div class="panel"><h2 class="h3">Deliver to</h2>' +
        '<div class="minimap" id="minimap"></div>' +
        '<div>' + (e.location.landmark ? '<b style="font-weight:700">' + esc(e.location.landmark) + '</b><br>' : '') +
          '<span class="' + (e.location.landmark ? 'muted' : '') + '">' + esc(area(e)) + '</span></div>' +
        '<div class="two"><a class="btn soft" href="' + core.mapsLink(e.location) + '" target="_blank" rel="noopener">' + I.map + 'Google Maps</a>' +
          '<a class="btn soft" id="driverBtn" href="' + waDelivery(e) + '" target="_blank" rel="noopener">' + I.truck + 'Send to driver</a></div>' +
      '</div>' +
      '<div class="panel"><h2 class="h3">Progress</h2>' + timeline(e) + '</div>' +
      '</div>';
    el.scrollTop = 0;

    if (MAK.geo.available()) {
      miniMap = MAK.geo.still($('minimap'), e.location.lat, e.location.lng);
      L.marker([e.location.lat, e.location.lng], {
        interactive: false,
        icon: L.divIcon({ html: ui.bigPin.replace('class="pin" ', 'width="40" height="52" '), className: '', iconSize: [40, 52], iconAnchor: [20, 52] })
      }).addTo(miniMap);
    } else {
      $('minimap').hidden = true;
    }

    var saveTimer = null;
    var saved = function () { var m = $('savedMsg'); if (m) { m.textContent = 'Saved'; setTimeout(function () { if ($('savedMsg') === m) m.textContent = ''; }, 2000); } };
    var saveNote = function () {
      clearTimeout(saveTimer);
      var cur = byId(e.id), v = $('vnote') ? $('vnote').value : null;
      if (v == null || !cur || v === (cur.vendorNote || '')) return;
      patch(e.id, { vendorNote: v }, true).then(function (u) { if (u) saved(); });
    };
    $('vnote').addEventListener('input', function () { clearTimeout(saveTimer); saveTimer = setTimeout(saveNote, 1200); });
    $('vnote').addEventListener('blur', saveNote);
    $('fprice').addEventListener('input', function () { $('fprice').value = $('fprice').value.replace(/\D/g, ''); });
    $('fprice').addEventListener('change', function () {
      var raw = $('fprice').value, cur = byId(e.id);
      var val = raw === '' ? null : Number(raw);
      if (!cur || val === cur.finalPrice) return;
      patch(e.id, { finalPrice: val }, true).then(function (u) { if (u) { saved(); if ($('quoteBtn')) $('quoteBtn').href = waQuote(u); if ($('driverBtn')) $('driverBtn').href = waDelivery(u); } });
    });
  }

  /* ---------- changes ---------- */
  function replace(u) { list = list.map(function (e) { return e.id === u.id ? u : e; }); }
  function fail(e) {
    if (e && e.status === 401) { pin = ''; ui.storeSet('mak.pin', ''); viewLogin('Enter your PIN again.'); }
    else ui.toast((e && e.message) || 'Something went wrong. Try again.');
    return null;
  }
  function repaint() { paintNav(); renderEnquiries(); renderMap(); }
  function patch(id, p, quiet) {
    return store.update(id, p, pin).then(function (u) {
      replace(u); repaint();
      if (!quiet && sel === id) renderDetail();
      return u;
    }).catch(fail);
  }
  function advance(id) {
    var e = byId(id); if (!e) return;
    var idx = stageIdx(e.stage); if (idx < 0 || idx >= MAK.stages.length - 1) return;
    var prev = e.stage, next = MAK.stages[idx + 1].id;
    if (tab === prev) { /* stay on the same tab so the next card is under the thumb */ }
    patch(id, { stage: next }).then(function (u) {
      if (u) ui.toast(cleanName(e.customer.name) + ' moved to ' + stageLabel(next), 'Undo', function () { patch(id, { stage: prev }); }, 6000);
    });
  }
  function closeEnquiry(id, reason) {
    var e = byId(id); if (!e) return;
    var prev = e.stage;
    patch(id, { stage: 'closed', closeReason: reason }).then(function (u) {
      if (u) ui.toast('Enquiry closed', 'Undo', function () { patch(id, { stage: prev }); }, 6000);
    });
  }
  function reopen(id) {
    var e = byId(id); if (!e) return;
    var to = core.stageBeforeClose(e);
    patch(id, { stage: to }).then(function (u) { if (u) ui.toast('Reopened in ' + stageLabel(to)); });
  }

  app.addEventListener('click', function (ev) {
    var t = ev.target;
    var b = t.closest('[data-next]'); if (b) { advance(b.dataset.next); return; }
    b = t.closest('[data-reopen]'); if (b) { reopen(b.dataset.reopen); return; }
    b = t.closest('[data-close]'); if (b && sel) { closeEnquiry(sel, b.dataset.close); return; }
    b = t.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderEnquiries(); return; }
    b = t.closest('[data-mapstage]'); if (b) { mapStages[b.dataset.mapstage] = !mapStages[b.dataset.mapstage]; renderMap(); return; }
    b = t.closest('[data-pcat]'); if (b) { priceCat = b.dataset.pcat; renderPrices(); return; }
    b = t.closest('[data-hide]'); if (b) { toggleHidden(b.dataset.hide); return; }
    if (t.closest('#closedBtn')) { showClosed = !showClosed; renderEnquiries(); return; }
    if (t.closest('#lockBtn')) { lock(); return; }
    if (t.closest('#soundBtn')) { sound = !sound; ui.storeSet('mak.sound', sound); paintSound(); if (sound) ding(); return; }
    if (t === $('drawerBg')) { location.hash = screen === 'map' ? '#/map' : '#/'; return; }
    b = t.closest('#rmSamples');
    if (b) {
      if (b.dataset.sure) {
        store.clearSamples(pin).then(load).catch(fail);
      } else { b.dataset.sure = '1'; b.textContent = 'Tap again to remove them for good'; }
    }
  });
  app.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.dataset && (t.dataset.price || t.dataset.factor)) onPriceChange(t);
  });
  app.addEventListener('keydown', function (ev) {
    var t = ev.target;
    if (ev.key === 'Enter' && t.dataset && (t.dataset.price || t.dataset.factor)) { ev.preventDefault(); t.blur(); }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && sel && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) location.hash = screen === 'map' ? '#/map' : '#/';
  });

  /* ---------- loading, polling, routing ---------- */
  function load() {
    return store.list(pin).then(function (rows) {
      if (!$('screen')) return;                     // the page was locked while this was loading
      var before = JSON.stringify(list), selBefore = sel ? JSON.stringify(byId(sel) || null) : '';
      list = rows.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
      if (known) {
        var arrivals = list.filter(function (e) { return !known[e.id]; });
        arrivals.forEach(function (e) { fresh[e.id] = 1; });
        if (arrivals.length) {
          var a = arrivals[0];
          ding();
          ui.toast(arrivals.length === 1 ? 'New enquiry from ' + a.customer.name : arrivals.length + ' new enquiries', 'Open', function () {
            tab = 'new'; location.hash = '#/e/' + a.id;
          }, 8000);
        }
      }
      known = {}; list.forEach(function (e) { known[e.id] = 1; });
      if (JSON.stringify(list) !== before) repaint();
      var focused = document.activeElement && $('drawer') && $('drawer').contains(document.activeElement) &&
        /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if (!focused && (sel ? JSON.stringify(byId(sel) || null) : '') !== selBefore) renderDetail();
    });
  }
  function stop() { clearInterval(timer); timer = null; }
  function route() {
    if (!$('screen')) return;
    var h = location.hash;
    var m = h.match(/^#\/(map\/)?e\/([\w-]+)/);
    var want = m ? (m[1] ? 'map' : 'enquiries') : /^#\/map/.test(h) ? 'map' : /^#\/prices/.test(h) ? 'prices' : 'enquiries';
    sel = m ? m[2] : null;
    if (want !== screen || !$('screen').firstChild) {
      if (bigMap) { bigMap.remove(); bigMap = null; }
      screen = want;
      if (screen === 'map') viewMap(); else if (screen === 'prices') viewPrices(); else viewEnquiries();
      window.scrollTo(0, 0);
    } else if (screen === 'enquiries') renderEnquiries();
    paintNav();
    renderDetail();
  }
  function start() {
    shell();
    screen = '';
    store.mode().then(function (m) { storeMode = m; });
    store.catalog().then(function () { return load(); }).then(function () {
      route();
      stop();
      timer = setInterval(function () { if (!document.hidden && pin) load().catch(function (e) { if (e && e.status === 401) fail(e); }); }, 5000);
    }).catch(function (e) {
      if (e && e.status === 401) viewLogin(pin ? 'Enter your PIN again.' : '');
      else { $('screen').innerHTML = '<p class="none">' + esc((e && e.message) || 'Could not load enquiries.') + '</p>'; }
    });
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && pin && timer) load().catch(function () {}); });

  if (pin) start(); else viewLogin();
})();
