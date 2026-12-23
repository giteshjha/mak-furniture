/* Small pieces shared by the shop and the owner page: icons, the product stage, the price sticker, size drawings. */
window.MAK = window.MAK || {};

(function () {
  var ui = {};

  ui.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- icons ---------- */
  var svg = function (body, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + body + '</svg>';
  };
  ui.icon = {
    phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2z"/>'),
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.4 7.4 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.2-.4a.5.5 0 0 0 0-.4c-.1-.1-.6-1.3-.8-1.8s-.4-.4-.6-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c.6.3 1.1.4 1.4.5a3.4 3.4 0 0 0 1.6.1 2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3z"/></svg>',
    back: svg('<path d="M15 18l-6-6 6-6"/>'),
    next: svg('<path d="M9 6l6 6-6 6"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', ' stroke-width="2.6"'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
    target: svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
    pin: svg('<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>'),
    list: svg('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    map: svg('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'),
    lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    share: svg('<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
    board: svg('<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>'),
    tag: svg('<path d="M3 12.5V4a1 1 0 0 1 1-1h8.5L21 11.5 12.5 20z"/><circle cx="7.8" cy="7.8" r="1.4" fill="currentColor"/>'),
    bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/>'),
    eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    eyeOff: svg('<path d="M4 4l16 16M10.6 6.2A9.5 9.5 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3 3.7M6.5 7.6A16.6 16.6 0 0 0 2 12s3.6 6 10 6a9.7 9.7 0 0 0 3.6-.7M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
    truck: svg('<path d="M2 6h11v10H2zM13 9h4.5l3.5 3.5V16h-8z"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>')
  };
  // the pin that sits in the middle of the delivery map
  ui.bigPin = '<svg class="pin" viewBox="0 0 40 52" aria-hidden="true"><path d="M20 51C20 51 38 33 38 19A18 18 0 1 0 2 19C2 33 20 51 20 51Z" fill="#15203a"/><circle cx="20" cy="19" r="7.5" fill="#fbce35"/></svg>';

  ui.rupees = MAK.rupees;

  /* ---------- the product stage: a cut-out photo standing on a wall-and-floor backdrop ----------
     Some source photos stop before the furniture does. photos.js records those sides (b, l, r) and the
     stage lets the furniture run off that edge instead of showing a sawn-off end. */
  ui.stage = function (design, o) {
    o = o || {};
    var ph = (MAK.photos && MAK.photos[design.code]) || { w: 4, h: 3, bleed: '' };
    var cls = 'stage' + (o.cls ? ' ' + o.cls : '');
    ['b', 'l', 'r'].forEach(function (k) { if (ph.bleed.indexOf(k) >= 0) cls += ' off-' + k; });
    return '<div class="' + cls + '"' + (o.attrs || '') + '>' +
      '<img src="' + MAK.img(design, !o.full) + '" width="' + ph.w + '" height="' + ph.h + '" alt="' + (o.alt === '' ? '' : ui.esc(design.name)) + '"' +
        (o.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">' +
      (o.inner || '') + '</div>';
  };

  /* ---------- the price sticker ---------- */
  ui.sticker = function (price, o) {
    o = o || {};
    return '<span class="sticker' + (o.cls ? ' ' + o.cls : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>' +
      (o.from ? '<small>from</small>' : '') + '<b data-n="' + price + '">' + MAK.rupees(price) + '</b>' +
      (o.sub != null ? '<span class="sticker-sub">' + ui.esc(o.sub) + '</span>' : '') + '</span>';
  };
  // Change the number on a sticker, counting from the old price to the new one.
  ui.setPrice = function (el, price, sub) {
    if (!el) return;
    var b = el.querySelector('b'), from = Number(b.getAttribute('data-n')) || price;
    var subEl = el.querySelector('.sticker-sub');
    if (subEl && sub != null) subEl.textContent = sub;
    b.setAttribute('data-n', price);
    if (from === price || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { b.textContent = MAK.rupees(price); return; }
    var t0 = null, ms = 380, token = (el._tok = (el._tok || 0) + 1);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    function step(t) {
      if (el._tok !== token) return;
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / ms); k = 1 - Math.pow(1 - k, 3);
      b.textContent = MAK.rupees(Math.round((from + (price - from) * k) / 100) * 100);
      if (k < 1) requestAnimationFrame(step); else b.textContent = MAK.rupees(price);
    }
    requestAnimationFrame(step);
  };

  /* ---------- the big price: every digit sits on its own reel and rolls to the new price ---------- */
  var still = function () { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };
  ui.still = still;
  var REEL = '0123456789'.split('').map(function (n) { return '<i>' + n + '</i>'; }).join('');
  function reels(text, fromText) {              // fromText: the price shown before, matched digit by digit from the right
    var out = '', n = text.length, m = fromText ? fromText.length : 0;
    for (var i = 0; i < n; i++) {
      var ch = text.charAt(i);
      if (ch < '0' || ch > '9') { out += '<span class="roll-c">' + ch + '</span>'; continue; }
      var was = fromText ? fromText.charAt(m - (n - i)) : ch;
      if (!(was >= '0' && was <= '9')) was = '0';
      out += '<span class="roll-d"><span class="roll-s" data-to="' + ch + '" style="transform:translateY(-' + (was * 10) + '%);transition-delay:' + ((n - 1 - i) * 45) + 'ms">' + REEL + '</span></span>';
    }
    return out;
  }
  ui.bigPrice = function (price, id) {
    return '<span class="roll" id="' + id + '" data-n="' + price + '" role="img" aria-label="' + MAK.rupees(price) + '">' + reels(MAK.rupees(price)) + '</span>';
  };
  // The price is set as large as its place allows, and smaller when it is too long to fit. Returns the size in px.
  ui.fit = function (el) {
    if (!el || !el.parentNode) return 0;
    var before = el.style.fontSize;
    el.style.transition = 'none'; el.style.fontSize = '';
    var base = parseFloat(getComputedStyle(el).fontSize), w = el.offsetWidth, room = el.parentNode.clientWidth;
    var size = (w > room && room > 0) ? Math.floor(base * room / w) : base;
    el.style.fontSize = before; void el.offsetWidth;          // back to the old size, so the change is a smooth one
    el.style.transition = '';
    el.style.fontSize = size === base ? '' : size + 'px';
    return size;
  };
  ui.setBigPrice = function (el, price) {
    if (!el) return;
    var was = Number(el.getAttribute('data-n'));
    if (was === price) return;
    el.setAttribute('data-n', price); el.setAttribute('aria-label', MAK.rupees(price));
    if (still()) { el.innerHTML = reels(MAK.rupees(price)); ui.fit(el); return; }
    el.innerHTML = reels(MAK.rupees(price), MAK.rupees(was));
    ui.fit(el);
    void el.offsetWidth;                         // start from the old digits, then let them roll
    Array.prototype.forEach.call(el.querySelectorAll('.roll-s'), function (s) { s.style.transform = 'translateY(-' + (s.getAttribute('data-to') * 10) + '%)'; });
  };
  // The price is fitted to its place and stays there: it never moves to meet the furniture and never touches it.
  ui.seat = function (host, num) {
    if (!host || !num) return 0;
    var size = ui.fit(num);
    host.style.setProperty('--num-now', size + 'px');
    return size;
  };
  ui.photo = function (design) { return (MAK.photos && MAK.photos[design.code]) || { w: 4, h: 3, bleed: '' }; };

  /* ---------- small drawings that show what a size means ---------- */
  var G = function (w, h, body) { return '<svg class="glyph" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true">' + body + '</svg>'; };
  function sofaPiece(x, seats) {              // one sofa seen from the front: arms, back and one cushion per seat
    var sw = 13, w = seats * sw + 10, out = '';
    out += '<rect x="' + x + '" y="6" width="' + w + '" height="16" rx="4" class="g-fill"/>';
    out += '<rect x="' + x + '" y="13" width="5" height="13" rx="2.5" class="g-ink"/><rect x="' + (x + w - 5) + '" y="13" width="5" height="13" rx="2.5" class="g-ink"/>';
    for (var i = 0; i < seats; i++) out += '<rect x="' + (x + 5.8 + i * sw) + '" y="16" width="' + (sw - 1.6) + '" height="9" rx="2" class="g-ink"/>';
    return { svg: out, w: w };
  }
  ui.sizeGlyph = function (size) {
    if (size.bed) {                           // top view, drawn to scale: 9 units to a foot
      var u = 7, W = 6 * u + 6, H = 6.5 * u + 6, w = size.bed[0] * u, h = size.bed[1] * u, x = (W - w) / 2, y = 3;
      return G(W, H, '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" class="g-fill"/>' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="5" rx="2.5" class="g-ink"/>' +
        '<rect x="' + (x + 3) + '" y="' + (y + 8) + '" width="' + (w / 2 - 4.5) + '" height="8" rx="2.5" class="g-paper"/>' +
        '<rect x="' + (x + w / 2 + 1.5) + '" y="' + (y + 8) + '" width="' + (w / 2 - 4.5) + '" height="8" rx="2.5" class="g-paper"/>');
    }
    if (size.seats) {
      var x0 = 1, body = '';
      size.seats.forEach(function (n) { var p = sofaPiece(x0, n); body += p.svg; x0 += p.w + 5; });
      return G(x0 - 4, 30, body);
    }
    if (size.corner) {                        // top view of an L
      return G(74, 46, '<path d="M3 3h68v18H27v22H3z" class="g-fill" stroke-linejoin="round"/>' +
        '<path d="M3 3h68v6H9v34H3z" class="g-ink"/>' +
        '<rect x="12" y="12" width="13" height="8" rx="2" class="g-paper"/><rect x="27" y="12" width="13" height="8" rx="2" class="g-paper"/><rect x="42" y="12" width="13" height="8" rx="2" class="g-paper"/><rect x="57" y="12" width="12" height="8" rx="2" class="g-paper"/>' +
        '<rect x="12" y="22" width="13" height="9" rx="2" class="g-paper"/><rect x="12" y="33" width="13" height="8" rx="2" class="g-paper"/>');
    }
    if (size.ft) {                            // a ruler as long as the unit is wide
      var per = 84 / size.ftMax, len = size.ft * per, ticks = '';
      for (var f = 0; f <= size.ft + 0.001; f += 1) ticks += '<path d="M' + (2 + f * per) + ' 5v' + (f % 1 ? 4 : 7) + '" class="g-tick"/>';
      return G(88, 16, '<rect x="2" y="2" width="' + len + '" height="12" rx="3" class="g-fill"/>' + ticks);
    }
    return '';
  };

  /* ---------- dates and phone numbers ---------- */
  ui.ago = function (t, now) {
    var s = Math.max(0, Math.round(((now || Date.now()) - t) / 1000));
    if (s < 60) return 'just now';
    var m = Math.round(s / 60); if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    var d = Math.round(h / 24); if (d < 7) return d + (d === 1 ? ' day ago' : ' days ago');
    return ui.date(t);
  };
  ui.date = function (t) { return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
  ui.dateTime = function (t) {
    return new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  };
  ui.phone = function (p) { p = String(p || ''); return p.length === 10 ? p.slice(0, 5) + ' ' + p.slice(5) : p; };

  /* ---------- toast ---------- */
  var toastTimer = null;
  ui.toast = function (text, actionLabel, onAction, ms) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    clearTimeout(toastTimer);
    var el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status');
    el.innerHTML = '<span>' + ui.esc(text) + '</span>' + (actionLabel ? '<button type="button">' + ui.esc(actionLabel) + '</button>' : '');
    document.body.appendChild(el);
    if (actionLabel) el.querySelector('button').onclick = function () { el.remove(); onAction(); };
    toastTimer = setTimeout(function () { el.remove(); }, ms || 3500);
  };

  /* ---------- what this browser remembers ---------- */
  ui.storeGet = function (key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  };
  ui.storeSet = function (key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } };

  MAK.ui = ui;
})();
