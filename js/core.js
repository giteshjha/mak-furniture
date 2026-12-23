/* Enquiry rules. This one file is used by the server (server.js) and by the browser's offline fallback
   (store.js), so an enquiry is checked, priced and moved through its stages the same way in both. */
window.MAK = window.MAK || {};

(function () {
  var STAGE_IDS = MAK.stages.map(function (s) { return s.id; }).concat(['closed']);
  var clean = function (v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); };

  var core = {};

  core.mapsLink = function (loc) { return 'https://www.google.com/maps?q=' + loc.lat + ',' + loc.lng; };
  core.phoneOk = function (p) { return /^[6-9]\d{9}$/.test(p); };
  core.digits = function (p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    return d;
  };

  /* Turn the customer's cart lines into priced enquiry items. Prices always come from the catalogue. */
  core.buildItems = function (lines) {
    if (!Array.isArray(lines) || !lines.length) throw new Error('Add at least one design to your enquiry.');
    return lines.map(function (l) {
      var d = MAK.design(l.code);
      if (!d) throw new Error('This design is no longer in the catalogue: ' + l.code);
      var low = MAK.cheapest(d), mats = MAK.materialsFor(d);
      var size = d.sizes.filter(function (s) { return s.id === l.sizeId; })[0] || d.sizes.filter(function (s) { return s.id === low.s; })[0];
      var mat = mats.filter(function (m) { return m.id === l.materialId; })[0] || mats.filter(function (m) { return m.id === low.m; })[0];
      var qty = Math.max(1, Math.min(10, parseInt(l.qty, 10) || 1));
      return {
        code: d.code, cat: d.cat, name: d.name,
        sizeId: size.id, sizeLabel: size.label + (size.bed ? ' (' + size.sub + ')' : ''),
        materialId: mat.id, materialName: mat.name,
        qty: qty, unitPrice: MAK.price(d, size.id, mat.id)
      };
    });
  };
  core.total = function (items) {
    return items.reduce(function (t, i) { return t + i.unitPrice * i.qty; }, 0);
  };

  /* Check what the customer sent and build the stored enquiry. Throws an Error with a message for the customer. */
  core.newEnquiry = function (input, id, now, key) {
    input = input || {};
    var c = input.customer || {}, loc = input.location || {};
    var name = clean(c.name, 60), phone = core.digits(c.phone);
    if (!name) throw new Error('Enter your name.');
    if (!core.phoneOk(phone)) throw new Error('Enter a 10-digit mobile number.');
    var lat = Number(loc.lat), lng = Number(loc.lng);
    if (!isFinite(lat) || !isFinite(lng) || lat < 6 || lat > 37.5 || lng < 68 || lng > 97.5) {
      throw new Error('Set your delivery location on the map.');
    }
    var items = core.buildItems(input.items);
    return {
      id: id, key: key || core.newKey(), createdAt: now, sample: false,
      source: input.source === 'whatsapp' ? 'whatsapp' : 'web',
      customer: { name: name, phone: phone },
      location: { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6,
                  address: clean(loc.address, 200), landmark: clean(loc.landmark, 120) },
      note: clean(input.note, 500),
      items: items, total: core.total(items),
      stage: 'new', history: [{ stage: 'new', at: now }],
      vendorNote: '', finalPrice: null, closeReason: ''
    };
  };

  /* The secret part of a customer's tracking link, so one customer cannot open another's enquiry. */
  core.newKey = function () {
    var out = '', abc = 'abcdefghjkmnpqrstuvwxyz23456789';
    for (var i = 0; i < 12; i++) out += abc.charAt(Math.floor(Math.random() * abc.length));
    return out;
  };
  /* What the customer sees on their tracking page: no shop notes, no reason for closing. */
  core.customerView = function (enq) {
    return {
      id: enq.id, key: enq.key, createdAt: enq.createdAt, source: enq.source, stage: enq.stage,
      history: enq.history.map(function (h) { return { stage: h.stage, at: h.at }; }),
      customer: { name: enq.customer.name, phone: enq.customer.phone },
      location: enq.location, items: enq.items, total: enq.total, finalPrice: enq.finalPrice
    };
  };
  /* Words for the customer at each stage. */
  core.customerStages = [
    { id: 'new',       label: 'Enquiry received', now: 'We have your enquiry and will call you soon.' },
    { id: 'contacted', label: 'We called you',    now: 'We have spoken to you. Tell us when you are ready to order.' },
    { id: 'confirmed', label: 'Order confirmed',  now: 'Your order is confirmed. We will deliver it to your pin on the map.' },
    { id: 'delivered', label: 'Delivered',        now: 'Your furniture has been delivered. Thank you.' }
  ];

  core.nextId = function (list) {
    var max = 1000;
    list.forEach(function (e) { var n = parseInt(String(e.id).replace(/\D/g, ''), 10); if (n > max) max = n; });
    return 'MAK-' + (max + 1);
  };

  /* The shop owner's changes: move stage, close with a reason, note, final price. */
  core.applyPatch = function (enq, patch, now) {
    patch = patch || {};
    if (patch.stage != null && patch.stage !== enq.stage) {
      if (STAGE_IDS.indexOf(patch.stage) < 0) throw new Error('Unknown stage.');
      enq.stage = patch.stage;
      enq.history.push({ stage: patch.stage, at: now });
      if (patch.stage !== 'closed') enq.closeReason = '';
    }
    if (patch.closeReason != null) enq.closeReason = clean(patch.closeReason, 80);
    if (patch.vendorNote != null) enq.vendorNote = String(patch.vendorNote).slice(0, 1000);
    if (patch.finalPrice !== undefined) {
      var n = patch.finalPrice === null || patch.finalPrice === '' ? null : Math.round(Number(patch.finalPrice));
      if (n !== null && (!isFinite(n) || n < 0 || n > 10000000)) throw new Error('Enter the final price in rupees.');
      enq.finalPrice = n;
    }
    return enq;
  };

  /* The stage an enquiry was in before it was closed, so it can be reopened there. */
  core.stageBeforeClose = function (enq) {
    for (var i = enq.history.length - 1; i >= 0; i--) {
      if (enq.history[i].stage !== 'closed') return enq.history[i].stage;
    }
    return 'new';
  };

  /* The message the customer sends on WhatsApp. */
  core.whatsappText = function (enq) {
    var L = ['Hello ' + MAK.shop.name + ', I would like to enquire about:', ''];
    enq.items.forEach(function (i, n) {
      L.push((n + 1) + '. ' + i.name + ' (' + i.code + ')');
      L.push('   ' + i.sizeLabel + ', ' + i.materialName);
      L.push('   ' + MAK.rupees(i.unitPrice) + (i.qty > 1 ? ' × ' + i.qty + ' = ' + MAK.rupees(i.unitPrice * i.qty) : ''));
    });
    L.push('', 'Estimated total: ' + MAK.rupees(enq.total), '');
    L.push('Name: ' + enq.customer.name);
    L.push('Mobile: ' + enq.customer.phone);
    var where = [enq.location.landmark, enq.location.address].filter(Boolean).join(', ');
    if (where) L.push('Deliver to: ' + where);
    L.push('Map: ' + core.mapsLink(enq.location));
    if (enq.note) L.push('Note: ' + enq.note);
    if (enq.id) L.push('Enquiry no: ' + enq.id);
    return L.join('\n');
  };
  core.whatsappLink = function (number, text) {
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
  };

  /* Sample enquiries so the owner page is not empty in a demo. Every one is marked sample: true. */
  core.seed = function (now) {
    var H = 3600 * 1000, D = 24 * H;
    var mk = function (n, ago, stage, src, name, phone, lat, lng, addr, landmark, note, lines, extra) {
      var e = core.newEnquiry({
        source: src, customer: { name: name, phone: phone },
        location: { lat: lat, lng: lng, address: addr, landmark: landmark }, note: note, items: lines
      }, 'MAK-' + (1000 + n), now - ago, 'sample' + n + 'key' + n);
      e.sample = true;
      var order = ['new', 'contacted', 'confirmed', 'delivered'];
      var upto = stage === 'closed' ? 1 : order.indexOf(stage);
      for (var i = 1; i <= upto; i++) e.history.push({ stage: order[i], at: Math.min(now - 20 * 60 * 1000, now - ago + i * (ago / (upto + 1))) });
      if (stage === 'closed') { e.history.push({ stage: 'closed', at: now - ago / 3 }); }
      e.stage = stage;
      Object.keys(extra || {}).forEach(function (k) { e[k] = extra[k]; });
      return e;
    };
    var city = MAK.shop.city;
    return [
      mk(8, 25 * 60 * 1000, 'new', 'web', 'Anitha R (sample)', '9000000008', 12.9719, 77.6412, 'Indiranagar, ' + city, '2nd floor, near the metro station',
        'Please call after 6 pm.', [{ code: 'BD-06', sizeId: 'king', materialId: 'eng', qty: 1 }, { code: 'DT-04', sizeId: 'w0', materialId: 'eng', qty: 1 }]),
      mk(7, 3 * H, 'new', 'whatsapp', 'Imran S (sample)', '9000000007', 12.9698, 77.7500, 'Whitefield, ' + city, 'Villa 14, behind the school',
        '', [{ code: 'CS-05', sizeId: 'l6', materialId: 'std', qty: 1 }]),
      mk(6, 1 * D, 'contacted', 'web', 'Lakshmi N (sample)', '9000000006', 12.9308, 77.5838, 'Jayanagar 4th Block, ' + city, 'Opposite the park',
        'Can the bed be 6 inches lower?', [{ code: 'BD-12', sizeId: 'queen', materialId: 'ply', qty: 1 }],
        { vendorNote: 'Spoke on phone. Wants a lower height, sending revised price tomorrow.' }),
      mk(5, 2 * D, 'confirmed', 'web', 'Suresh B (sample)', '9000000005', 13.1007, 77.5963, 'Yelahanka New Town, ' + city, 'House 221, 3rd cross',
        '', [{ code: 'SS-05', sizeId: 's32', materialId: 'std', qty: 1 }, { code: 'TV-07', sizeId: 'w1', materialId: 'eng', qty: 1 }],
        { finalPrice: 32500, vendorNote: 'Advance received. Delivery on Sunday.' }),
      mk(4, 6 * D, 'delivered', 'whatsapp', 'Farah K (sample)', '9000000004', 12.9116, 77.6474, 'HSR Layout Sector 2, ' + city, 'Flat 302',
        '', [{ code: 'SR-01', sizeId: 'w1', materialId: 'eng', qty: 2 }], { finalPrice: 10000 }),
      mk(3, 4 * D, 'closed', 'web', 'Naveen P (sample)', '9000000003', 12.9915, 77.5544, 'Rajajinagar, ' + city, '',
        '', [{ code: 'CU-02', sizeId: 'w2', materialId: 'teak', qty: 1 }], { closeReason: 'Price too high' })
    ];
  };

  MAK.core = core;
})();
