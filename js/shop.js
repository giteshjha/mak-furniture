/* The customer side: home, category, design picker, enquiry, and the customer's own tracking page.
   One page, routed by the # part of the address. */
(function () {
  var ui = MAK.ui, esc = ui.esc, I = ui.icon, shop = MAK.shop, core = MAK.core, rupees = MAK.rupees;
  var app = document.getElementById('app');
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- what this browser remembers ---------- */
  var cart = ui.storeGet('mak.cart', []).filter(function (l) { return l && MAK.design(l.code); });
  var who = ui.storeGet('mak.customer', { name: '', phone: '', landmark: '', note: '' });
  var loc = ui.storeGet('mak.location', null);          // { lat, lng, address } once the customer has set it
  var sent = ui.storeGet('mak.sent', []);               // enquiries sent from this browser: [{ id, key, at }]
  var saveCart = function () { ui.storeSet('mak.cart', cart); };
  var cartCount = function () { return cart.reduce(function (n, l) { return n + l.qty; }, 0); };
  var sameLine = function (a, b) { return a.code === b.code && a.sizeId === b.sizeId && a.materialId === b.materialId; };

  // the shape of the stage each kind of furniture stands on
  var SHAPE = { 'tv-units': 'sq', 'shoe-racks': 'sq', 'dressing-tables': 'tall', 'crockery-units': 'tall', 'bookshelves': 'tall' };
  var BANDS = [
    { label: 'Under ₹10,000', min: 0, max: 10000 },
    { label: '₹10,000 to ₹20,000', min: 10000, max: 20000 },
    { label: '₹20,000 to ₹35,000', min: 20000, max: 35000 },
    { label: '₹35,000 and above', min: 35000, max: Infinity }
  ];

  var cleanup = null;                                   // set by a view that needs tearing down (map, timers)
  var catFilter = {}, catSort = {};                     // chosen type filter and sort per category
  var scrolls = {};                                     // remembered scroll position per category page
  var band = 0;                                         // chosen budget on the home page

  /* ---------- shared pieces ---------- */
  function top(backHref, backLabel, onPoster) {
    var n = cartCount();
    return '<header class="top' + (onPoster ? ' over' : '') + '"><div class="wrap">' +
      (backHref
        ? '<a class="back" href="' + backHref + '">' + I.back + '<span>' + esc(backLabel) + '</span></a>'
        : '<a class="brand" href="#/"><span class="sticker"><b>MAK</b></span>Furniture</a>') +
      '<a class="iconbtn" href="tel:+91' + shop.phone + '" aria-label="Call ' + esc(shop.name) + '">' + I.phone + '<span class="lbl-wide">' + shop.phoneDisplay + '</span></a>' +
      '<a class="iconbtn' + (n ? ' has' : '') + '" href="#/enquiry" id="cartBtn">' + I.list + '<span>Enquiry</span>' +
        (n ? '<span class="count">' + n + '</span>' : '') + '</a>' +
      '</div></header>';
  }
  function refreshCartBtn(pop) {
    var b = $('cartBtn'); if (!b) return;
    var n = cartCount();
    b.className = 'iconbtn' + (n ? ' has' : '') + (pop ? ' pop' : '');
    b.innerHTML = I.list + '<span>Enquiry</span>' + (n ? '<span class="count">' + n + '</span>' : '');
  }
  function sizeOf(d, id) { return d.sizes.filter(function (x) { return x.id === id; })[0]; }
  function matOf(d, id) { return MAK.materialsFor(d).filter(function (x) { return x.id === id; })[0]; }
  function choiceText(d, s, m) { return sizeOf(d, s).label + ', ' + matOf(d, m).name.toLowerCase(); }
  // keep a choice valid for a design; anything missing falls back to the lowest price
  function settle(d, st) {
    var low = MAK.cheapest(d);
    if (!sizeOf(d, st.s)) st.s = low.s;
    if (!matOf(d, st.m)) st.m = low.m;
    return st;
  }
  function sizeOpt(d, s, st, mini) {
    return '<button type="button" class="opt" role="radio" aria-checked="' + (s.id === st.s ? 'true' : 'false') + '" data-group="s" data-id="' + s.id + '">' +
      (mini ? '' : '<span class="opt-glyph">' + ui.sizeGlyph(s) + '</span>') +
      '<span class="opt-name">' + esc(s.label) + '</span>' +
      (s.sub && !mini ? '<span class="opt-sub">' + esc(s.sub) + '</span>' : '') +
      '<span class="opt-price">' + rupees(MAK.price(d, s.id, st.m)) + '</span>' +
      '<span class="tick">' + I.check + '</span></button>';
  }
  function matOpt(d, m, st, lowest, mini) {
    var price = rupees(MAK.price(d, st.s, m.id));
    if (mini) {
      return '<button type="button" class="opt" role="radio" aria-checked="' + (m.id === st.m ? 'true' : 'false') + '" data-group="m" data-id="' + m.id + '">' +
        '<span class="opt-name">' + esc(m.name) + '</span><span class="opt-price">' + price + '</span></button>';
    }
    return '<button type="button" class="opt mat" role="radio" aria-checked="' + (m.id === st.m ? 'true' : 'false') + '" data-group="m" data-id="' + m.id + '">' +
      '<span class="swatch" style="background-image:url(\'img/swatch/' + m.swatch + '.jpg\')"></span>' +
      '<span><span class="opt-name">' + esc(m.name) + '</span><span class="opt-sub" style="display:block">' + esc(m.note) + '</span>' +
        (lowest ? '<span class="lowest">Lowest price</span>' : '') + '</span>' +
      '<span class="opt-price">' + price + '</span>' +
      '<span class="tick">' + I.check + '</span></button>';
  }
  function card(d) {
    return '<a class="card" href="#/d/' + d.code + '">' +
      ui.stage(d, { cls: SHAPE[d.cat] || '' }) +
      '<div class="card-price"><small>from</small><b data-n="' + MAK.fromPrice(d) + '">' + rupees(MAK.fromPrice(d)) + '</b></div>' +
      '<div class="card-name">' + esc(d.name) + '</div>' +
      '<div class="card-meta">' + esc(d.type || MAK.cat(d.cat).name) + '</div></a>';
  }
  // The closing block of the home page: two plain ways to reach the shop. The number is the label of a button,
  // at button size; nothing here is larger than a section heading.
  function talk() {
    return '<section class="talk"><div class="wrap">' +
      '<div class="talk-text"><h2 class="h1">Rather talk to us?</h2>' +
        '<p class="lead">Call or WhatsApp ' + esc(shop.name) + '. Tell us the design code on the page, like BD-06, and we know exactly which one you mean.</p></div>' +
      '<div class="talk-btns"><a class="btn" href="tel:+91' + shop.phone + '">' + I.phone + 'Call ' + shop.phoneDisplay + '</a>' +
        '<a class="btn wa" href="' + core.whatsappLink(shop.whatsapp, 'Hello ' + shop.name + ', I have a question about your furniture.') + '" target="_blank" rel="noopener">' + I.wa + 'WhatsApp us</a></div>' +
      '<a class="owner" href="admin.html">Shop owner login</a>' +
      '</div></section>';
  }

  /* ---------- home ----------
     The page opens on a poster: the cheapest piece of each kind of furniture, the shop's lowest price first,
     each with its price beside or above it, never touching it. It moves on by itself; the row under it jumps to any of them. */
  var DWELL = 5200;
  function theme() { return 'night'; }
  function bleedCls(ph) { return ['b', 'l', 'r'].filter(function (k) { return ph.bleed.indexOf(k) >= 0; }).map(function (k) { return ' off-' + k; }).join(''); }

  function viewHome() {
    document.title = shop.name + ': furniture with the price on it';
    var slides = MAK.lowestFirst(), at = 0, first = slides[0];

    var tabs = slides.map(function (s, i) {
      return '<button type="button" class="hero-tab" role="tab" aria-selected="' + (i === 0 ? 'true' : 'false') + '" data-i="' + i + '">' +
        '<i></i><b>' + esc(s.cat.short || s.cat.name) + '</b><span>' + rupees(s.price) + '</span></button>';
    }).join('');

    var aisles = MAK.categories.map(function (c) {
      var list = MAK.designsIn(c.id); if (!list.length) return '';
      var cover = MAK.design(c.cover); if (!cover || cover.hidden) cover = list[0];
      var ph = ui.photo(cover);
      return '<a class="aisle' + bleedCls(ph) + '" href="#/c/' + c.id + '">' +
        '<span class="aisle-shot"><img src="' + MAK.img(cover) + '" width="' + ph.w + '" height="' + ph.h + '" alt="" loading="lazy" decoding="async"></span>' +
        '<span class="aisle-text"><span class="aisle-name">' + esc(c.short || c.name) + '</span>' +
        '<span class="aisle-meta">' + list.length + ' designs</span></span>' +
        ui.sticker(MAK.catFromPrice(c.id), { from: true }) + '</a>';
    }).join('');

    app.innerHTML =
      '<section class="hero th-' + theme(first.cat.id) + '" id="hero" aria-roledescription="carousel" aria-label="The lowest prices in the shop">' +
        top(null, null, true) +
        '<h1 class="vh">' + esc(shop.name) + ': furniture with the price on it</h1>' +
        '<div class="wrap hero-in">' +
          '<div class="hero-lift" id="hLift"><p class="hero-kick" id="hKick"></p>' +
            '<div class="hero-num gold">' + ui.bigPrice(first.price, 'hNum') + '</div></div>' +
          '<div class="hero-stage">' +
            '<div class="hero-prod" id="hProd"></div>' +
            '<div class="hero-foot"><p class="hero-name" id="hName"></p><p class="hero-sub" id="hSub"></p>' +
              '<div class="hero-cta"><a class="btn" id="hGo" href="#"></a><a class="linkbtn" id="hAll" href="#"></a></div></div>' +
          '</div>' +
          '<div class="hero-steer"><button type="button" class="hero-arrow" id="hPrev" aria-label="Lower price">' + I.back + '</button>' +
            '<span id="hCount" aria-live="polite"></span>' +
            '<button type="button" class="hero-arrow" id="hNext" aria-label="Next price up">' + I.next + '</button></div>' +
        '</div>' +
        '<div class="wrap"><div class="hero-tabs" id="hTabs" role="tablist" aria-label="Lowest price in each kind of furniture">' + tabs + '</div></div>' +
      '</section>' +

      '<main class="view">' +
      '<div class="wrap"><div id="mine"></div>' +

      '<section class="section"><div class="section-h"><h2 class="display">Every piece has<br>its price on it.</h2>' +
        '<p class="lead">Open a design, pick its size and material, and the price changes as you choose. Nothing to ask, nothing to guess.</p></div>' +
        '<div class="aisles">' + aisles + '</div></section>' +

      '<section class="section"><div class="section-h"><h2 class="h1">Start from your budget</h2></div>' +
        '<div class="toolbar"><div class="filters" id="bands"></div></div><p class="rail-count" id="railCount"></p><div class="rail" id="rail"></div></section>' +
      '</div>' +

      '<section class="how"><div class="wrap"><h2 class="h1">How ordering works</h2><ol class="steps">' +
        '<li><div><b>Choose</b><span>Pick the design, size and material. You see the price for exactly what you chose.</span></div></li>' +
        '<li><div><b>Send</b><span>Drop a pin on the map where it should be delivered and send the enquiry, here or on WhatsApp.</span></div></li>' +
        '<li><div><b>We call you</b><span>' + esc(shop.name) + ' calls to confirm the final price and the delivery day.</span></div></li>' +
      '</ol></div></section>' +
      talk() + '</main>';

    /* --- the poster --- */
    var hero = $('hero'), prod = $('hProd'), tabBox = $('hTabs');
    function seat() {
      ui.seat(hero, $('hNum'));
      // a longer price is set smaller and would make the poster a little shorter: hold the tallest height, so the page below never moves
      if (hero.offsetHeight > tallest) { tallest = hero.offsetHeight; hero.style.minHeight = tallest + 'px'; }
    }
    var tallest = 0;
    function show(i, dir, opening) {
      at = (i + slides.length) % slides.length;
      var s = slides[at], d = s.design, ph = ui.photo(d);
      hero.className = 'hero th-' + theme(s.cat.id) + (hero.classList.contains('paused') ? ' paused' : '');
      $('hKick').textContent = (s.cat.short || s.cat.name) + ' from';
      ui.setBigPrice($('hNum'), s.price);
      $('hName').textContent = d.name;
      $('hSub').textContent = choiceText(d, MAK.cheapest(d).s, MAK.cheapest(d).m) + (at === 0 ? '. The lowest price in the shop.' : '');
      $('hGo').href = '#/d/' + d.code; $('hGo').textContent = 'See this ' + s.cat.one;
      $('hAll').href = '#/c/' + s.cat.id; $('hAll').textContent = 'All ' + s.count + ' ' + (s.cat.short || s.cat.name).toLowerCase();
      $('hCount').textContent = (at + 1) + ' of ' + slides.length;

      var img = new Image();
      img.width = ph.w; img.height = ph.h; img.alt = d.name; img.decoding = 'async'; img.src = MAK.img(d);
      var old = prod.querySelectorAll('img');
      if (opening || ui.still()) { prod.innerHTML = ''; if (opening) img.className = 'open'; }
      else {
        img.className = dir > 0 ? 'in-r' : 'in-l';
        Array.prototype.forEach.call(old, function (o) {
          o.className = dir > 0 ? 'out-l' : 'out-r';
          setTimeout(function () { o.remove(); }, 480);
        });
      }
      prod.className = 'hero-prod' + bleedCls(ph);
      prod.appendChild(img);

      Array.prototype.forEach.call(tabBox.children, function (t, k) { t.setAttribute('aria-selected', k === at ? 'true' : 'false'); });
      var cur = tabBox.children[at];
      if (tabBox.scrollWidth > tabBox.clientWidth) tabBox.scrollTo({ left: cur.offsetLeft - (tabBox.clientWidth - cur.offsetWidth) / 2, behavior: opening ? 'auto' : 'smooth' });
      seat();
      new Image().src = MAK.img(slides[(at + 1) % slides.length].design);      // have the next one ready
    }
    show(0, 1, true);

    var hold = { hover: false, focus: false, touch: false, away: false };
    function pace() { hero.classList.toggle('paused', hold.hover || hold.focus || hold.touch || hold.away); }
    tabBox.addEventListener('animationend', function (e) { if (e.target.tagName === 'I') show(at + 1, 1); });    // the clock on the chosen tab
    tabBox.addEventListener('click', function (e) {
      var t = e.target.closest('.hero-tab'); if (!t) return;
      var i = +t.dataset.i; if (i !== at) show(i, i > at ? 1 : -1);
    });
    $('hPrev').addEventListener('click', function () { show(at - 1, -1); });
    $('hNext').addEventListener('click', function () { show(at + 1, 1); });
    hero.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(at + 1, 1); else if (e.key === 'ArrowLeft') show(at - 1, -1);
    });
    hero.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hold.hover = true; pace(); } });
    hero.addEventListener('pointerleave', function () { hold.hover = false; pace(); });
    // the poster waits while someone is moving through it with the keyboard; a mouse click or a tap leaves focus
    // on what was pressed, and that alone must not stop it for good
    hero.addEventListener('focusin', function (e) { var kb = false; try { kb = e.target.matches(':focus-visible'); } catch (x) { kb = true; } hold.focus = kb; pace(); });
    hero.addEventListener('focusout', function () { hold.focus = false; pace(); });
    // the picture and the name open the design, exactly like the "See this ..." button
    var swipedAt = 0;
    function openIt() { if (Date.now() - swipedAt > 500) location.hash = $('hGo').getAttribute('href'); }
    prod.addEventListener('click', openIt);
    $('hName').addEventListener('click', openIt);
    var x0 = null, y0 = 0;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; hold.touch = true; pace(); }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      hold.touch = false; pace();
      if (x0 == null || e.target.closest('.hero-tabs')) { x0 = null; return; }
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) { swipedAt = Date.now(); show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    }, { passive: true });
    var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) { hold.away = !en[0].isIntersecting; pace(); }, { threshold: 0.25 }) : null;
    if (seen) seen.observe(hero);
    var onSize = function () { tallest = 0; hero.style.minHeight = ''; seat(); };
    window.addEventListener('resize', onSize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if ($('hNum')) onSize(); });
    cleanup = function () { window.removeEventListener('resize', onSize); if (seen) seen.disconnect(); };

    /* --- budget --- */
    function paintBands() {
      $('bands').innerHTML = BANDS.map(function (b, i) {
        return '<button type="button" class="chip" data-b="' + i + '" aria-pressed="' + (i === band ? 'true' : 'false') + '">' + b.label + '</button>';
      }).join('');
      var b = BANDS[band];
      var list = MAK.designs.filter(function (x) { var p = MAK.fromPrice(x); return !x.hidden && p >= b.min && p < b.max; })
        .sort(function (x, y) { return MAK.fromPrice(x) - MAK.fromPrice(y); });
      $('railCount').textContent = list.length ? list.length + (list.length === 1 ? ' design' : ' designs') + ', lowest price first' : 'Nothing in this range yet.';
      $('rail').innerHTML = list.map(card).join('');
      $('rail').scrollLeft = 0;
    }
    paintBands();
    $('bands').addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      band = +b.dataset.b; paintBands();
    });

    // the customer's latest enquiry, until it is delivered or closed
    var last = sent[0];
    if (last) {
      MAK.store.track(last.id, last.key).then(function (enq) {
        var box = $('mine'); if (!box || enq.stage === 'closed' || enq.stage === 'delivered') return;
        var stg = core.customerStages.filter(function (x) { return x.id === enq.stage; })[0];
        box.innerHTML = '<a class="mine" href="#/track/' + enq.id + '/' + enq.key + '"><span class="dot"></span>' +
          '<span><b>Your enquiry ' + esc(enq.id) + '</b><br><span class="small">' + esc(stg.label) + '</span></span><span class="go">See status</span></a>';
      }).catch(function () { /* the enquiry is gone; nothing to show */ });
    }
  }

  /* ---------- category ---------- */
  function viewCategory(catId) {
    var c = MAK.cat(catId), all = MAK.designsIn(catId);
    document.title = c.name + ' | ' + shop.name;
    var types = (c.types || []).filter(function (t) { return all.some(function (d) { return d.type === t; }); });
    var cur = catFilter[catId] || '', sort = catSort[catId] || 'low';

    app.innerHTML = top('#/', 'All furniture') + '<main class="view"><div class="wrap">' +
      '<div class="pagehead"><h1 class="display">' + esc(c.name) + '</h1>' +
        '<p class="muted">The price under each one is its lowest price. Open a design to choose the size and material and see the price change.</p></div>' +
      '<div class="toolbar">' + (types.length ? '<div class="filters" id="filters"></div>' : '<div class="filters"></div>') +
        '<label class="sort"><span>Sort</span><select id="sort" aria-label="Sort designs">' +
          '<option value="low"' + (sort === 'low' ? ' selected' : '') + '>Lowest price first</option>' +
          '<option value="high"' + (sort === 'high' ? ' selected' : '') + '>Highest price first</option></select></label></div>' +
      '<div class="grid" id="grid"></div>' +
      '</div>' + talk() + '</main>';

    function paint() {
      if (types.length) {
        $('filters').innerHTML =
          '<button type="button" class="chip" data-t="" aria-pressed="' + (cur === '' ? 'true' : 'false') + '">All<span class="n">' + all.length + '</span></button>' +
          types.map(function (t) {
            var n = all.filter(function (d) { return d.type === t; }).length;
            return '<button type="button" class="chip" data-t="' + esc(t) + '" aria-pressed="' + (cur === t ? 'true' : 'false') + '">' + esc(t) + '<span class="n">' + n + '</span></button>';
          }).join('');
      }
      var list = (cur ? all.filter(function (d) { return d.type === cur; }) : all.slice());
      list = list.map(function (d, i) { return { d: d, i: i, p: MAK.fromPrice(d) }; })
        .sort(function (a, b) { return (sort === 'low' ? a.p - b.p : b.p - a.p) || a.i - b.i; })
        .map(function (x) { return x.d; });
      $('grid').innerHTML = list.map(card).join('');
    }
    paint();
    if (types.length) {
      $('filters').addEventListener('click', function (e) {
        var b = e.target.closest('.chip'); if (!b) return;
        cur = catFilter[catId] = b.dataset.t;
        paint();
      });
    }
    $('sort').addEventListener('change', function () { sort = catSort[catId] = $('sort').value; paint(); });
  }

  /* ---------- design picker ---------- */
  function viewDesign(code, params) {
    var d = MAK.design(code), c = MAK.cat(d.cat);
    var st = settle(d, { s: params.s, m: params.m });
    var siblings = MAK.designsIn(d.cat);
    if (siblings.indexOf(d) < 0) siblings = [d].concat(siblings);

    app.innerHTML = top('#/c/' + c.id, c.name) + '<main class="view"><div class="wrap"><div class="design">' +
      '<div class="d-left"><div class="d-stage" id="dStage"></div>' +
        '<div class="group"><div class="group-h"><div class="h3">Design</div><span>' + siblings.length + ' ' + esc(c.name.toLowerCase()) + ' to choose from</span></div>' +
        '<div class="strip" id="strip" role="radiogroup" aria-label="Design">' + siblings.map(function (x) {
          return '<button type="button" class="thumb" role="radio" aria-checked="false" data-code="' + x.code + '" aria-label="' + esc(x.name) + ', from ' + rupees(MAK.fromPrice(x)) + '">' +
            ui.stage(x, { alt: '' }) + '</button>';
        }).join('') + '</div></div></div>' +
      '<div class="d-right" id="dRight"></div>' +
      '</div></div></main>' +
      '<div class="buybar"><div class="wrap">' +
        '<div class="sum">' + ui.sticker(0, { cls: 'lg', id: 'barTag' }) + '<span class="muted" id="barSum"></span></div>' +
        '<button type="button" class="btn js-add" id="barBtn"></button>' +
      '</div></div>';
    document.body.classList.add('has-bar');

    function line() { return { code: d.code, sizeId: st.s, materialId: st.m, qty: 1 }; }
    function inCart() { var l = line(); return cart.some(function (x) { return sameLine(x, l); }); }
    function price() { return MAK.price(d, st.s, st.m); }

    function seatStage() { ui.seat($('poster'), $('stageNum')); }
    function paintStage() {
      var ph = ui.photo(d);
      $('dStage').innerHTML = '<div class="poster' + bleedCls(ph) + (SHAPE[d.cat] === 'tall' ? ' tall' : '') + '" id="poster">' +
        '<div class="poster-lift" id="pLift"><p class="poster-kick" id="stageSub">' + esc(choiceText(d, st.s, st.m)) + '</p>' +
          '<div class="poster-num gold">' + ui.bigPrice(price(), 'stageNum') + '</div></div>' +
        '<div class="poster-prod" id="pProd" style="--shape:' + (ph.w / ph.h).toFixed(4) + '"><img src="' + MAK.img(d) + '" width="' + ph.w + '" height="' + ph.h + '" alt="' + esc(d.name) + '" fetchpriority="high" decoding="async"></div>' +
        '</div><button type="button" class="iconbtn share" id="shareBtn">' + I.share + '<span>Share</span></button>';
      seatStage();
      var strip = $('strip');
      Array.prototype.forEach.call(strip.children, function (t) { t.setAttribute('aria-checked', t.dataset.code === d.code ? 'true' : 'false'); });
      var cur = strip.querySelector('[aria-checked="true"]');
      if (cur && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = Math.max(0, cur.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + 42);
    }
    function paintRight() {
      var mats = MAK.materialsFor(d);
      var lowM = mats.reduce(function (a, m) { return MAK.price(d, st.s, m.id) < MAK.price(d, st.s, a.id) ? m : a; }, mats[0]);
      var n = d.sizes.length;
      $('dRight').innerHTML =
        '<div class="d-title"><h1 class="h1">' + esc(d.name) + '</h1>' +
          '<p class="muted">' + (d.type ? esc(d.type) + ', design ' : 'Design ') + d.code + '</p></div>' +
        '<div class="group"><div class="h3">' + c.sizeLabel + '</div>' +
          '<div class="opts cols ' + (n === 1 ? 'c1' : n === 3 ? 'c3' : '') + '" role="radiogroup" aria-label="' + c.sizeLabel + '">' +
            d.sizes.map(function (s) { return sizeOpt(d, s, st); }).join('') + '</div>' +
          (n === 1 ? '<p class="muted small">This design is made in one seating. Ask us on call if you need a different one.</p>' : '') + '</div>' +
        '<div class="group"><div class="h3">Material</div>' +
          '<div class="opts" role="radiogroup" aria-label="Material">' + mats.map(function (m) { return matOpt(d, m, st, m === lowM); }).join('') + '</div></div>' +
        '<div class="d-buy"><button type="button" class="btn block js-add"></button></div>' +
        '<p class="muted small">This is the price of the furniture. ' + esc(shop.name) + ' confirms the final price and the delivery charge on call.</p>';
    }
    function paintBuy(animate) {
      var p = price(), sum = choiceText(d, st.s, st.m), has = inCart();
      var bar = $('barTag');
      if (animate) { ui.setPrice(bar, p); ui.setBigPrice($('stageNum'), p); $('stageSub').textContent = sum; seatStage(); }
      else { bar.querySelector('b').textContent = rupees(p); bar.querySelector('b').setAttribute('data-n', p); }
      $('barSum').textContent = (has ? 'In your enquiry: ' : '') + sum;
      Array.prototype.forEach.call(document.querySelectorAll('.js-add'), function (b) { b.textContent = has ? 'Review and send enquiry' : 'Add to enquiry'; });
    }
    var picked = !!(params && (params.s || params.m));
    function sync() {
      document.title = d.name + ' | ' + shop.name;
      // the choice goes into the address only once the customer has made one, so a plain link always opens on the lowest price
      history.replaceState(null, '', '#/d/' + d.code + (picked ? '?s=' + st.s + '&m=' + st.m : ''));
    }

    paintStage(); paintRight(); paintBuy(false); sync();

    function add() {
      if (inCart()) { location.hash = '#/enquiry'; return; }
      cart.push(line()); saveCart(); refreshCartBtn(true); paintBuy(false);
      addedSheet(d, st);
    }
    function share() {
      var url = location.href, text = d.name + ' (' + d.code + '), ' + choiceText(d, st.s, st.m) + ': ' + rupees(price()) + ' at ' + shop.name;
      if (navigator.share) { navigator.share({ title: d.name, text: text, url: url }).catch(function () { /* closed without sharing */ }); return; }
      var done = function () { ui.toast('Link copied. Paste it in any chat.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text + '\n' + url).then(done, function () { ui.toast('Copy the address from the top of the page.'); });
      else ui.toast('Copy the address from the top of the page.');
    }
    var main = app.querySelector('main');
    main.addEventListener('click', function (e) {
      var t = e.target.closest('.thumb');
      if (t) {
        if (t.dataset.code === d.code) return;
        d = MAK.design(t.dataset.code);
        settle(d, st); paintStage(); paintRight(); paintBuy(false); sync();
        if (window.innerWidth < 900) window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      var o = e.target.closest('.opt');
      if (o) { st[o.dataset.group] = o.dataset.id; picked = true; paintRight(); paintBuy(true); sync(); return; }
      if (e.target.closest('.js-add')) { add(); return; }
      if (e.target.closest('#shareBtn')) share();
    });
    $('barBtn').addEventListener('click', add);

    var onSize = function () { if ($('poster')) seatStage(); };
    window.addEventListener('resize', onSize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(onSize);
    cleanup = function () { document.body.classList.remove('has-bar'); window.removeEventListener('resize', onSize); };
  }

  function addedSheet(d, st) {
    var bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="Added to your enquiry">' +
      '<div class="line-item">' + ui.stage(d, { alt: '' }) +
        '<div><div class="h3">Added to your enquiry</div>' +
        '<div class="muted small">' + esc(d.name) + ', ' + esc(choiceText(d, st.s, st.m)) + '</div>' +
        '<div style="margin-top:8px">' + ui.sticker(MAK.price(d, st.s, st.m)) + '</div></div></div>' +
      '<a class="btn block" href="#/enquiry">Review and send enquiry</a>' +
      '<a class="btn soft block" href="#/">Add more furniture</a>' +
      '</div>';
    document.body.appendChild(bg);
    var close = function () { bg.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('a')) close(); });
    bg.querySelector('a').focus();
  }

  /* ---------- enquiry ---------- */
  function viewEnquiry() {
    document.title = 'Your enquiry | ' + shop.name;
    if (!cart.length) {
      app.innerHTML = top('#/', 'All furniture') + '<main class="view"><div class="wrap"><div class="empty">' +
        '<h1 class="h1">Your enquiry is empty</h1>' +
        '<p class="muted">Open any design, choose its size and material, and add it here. Then send it to ' + esc(shop.name) + ' with your delivery location.</p>' +
        '<a class="btn" href="#/">Browse furniture</a></div></div></main>';
      return;
    }

    app.innerHTML = top('#/', 'All furniture') + '<main class="view"><div class="wrap">' +
      '<div class="pagehead"><h1 class="h1">Your enquiry</h1></div>' +
      '<form class="enq" id="enqForm" novalidate>' +
      '<section class="block enq-sel"><h2 class="h2">Your selection</h2><div id="items"></div></section>' +

      '<section class="block enq-loc" id="locBlock"><h2 class="h2">Where should we deliver?</h2>' +
        '<div class="locbtns">' +
          '<button type="button" class="btn line" id="gpsBtn">' + I.target + '<span>Use my current location</span></button>' +
          '<div><div class="search">' + I.search + '<input class="input" id="q" type="search" placeholder="Or search your area or landmark" autocomplete="off" enterkeyhint="search" aria-label="Search your area or landmark">' +
          '<ul class="results" id="results" hidden></ul></div></div>' +
        '</div>' +
        '<p class="err" id="gpsErr" hidden></p>' +
        '<div class="mapbox" id="mapbox"><div class="map" id="map"></div><span class="pindot"></span>' + ui.bigPin +
          '<div class="maphint" id="maphint">Drag the map until the pin sits on your building</div></div>' +
        '<div class="where" id="where"></div>' +
        '<p class="err" id="locErr" hidden>Set your delivery location: use your current location, search, or drag the map.</p>' +
        '<div class="field"><label for="landmark">Flat or house number, landmark <span>(optional)</span></label>' +
          '<input class="input" id="landmark" maxlength="120" autocomplete="address-line1" value="' + esc(who.landmark || '') + '"></div>' +
      '</section>' +

      '<section class="block enq-who"><h2 class="h2">Your details</h2>' +
        '<div class="two-fields">' +
        '<div class="field" id="fName"><label for="name">Name</label>' +
          '<input class="input" id="name" maxlength="60" autocomplete="name" value="' + esc(who.name || '') + '">' +
          '<span class="err" hidden>Enter your name.</span></div>' +
        '<div class="field" id="fPhone"><label for="phone">Mobile number</label>' +
          '<div class="phone"><span class="pre">+91</span><input class="input" id="phone" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel-national" value="' + esc(who.phone || '') + '"></div>' +
          '<span class="err" hidden>Enter a 10-digit mobile number.</span></div>' +
        '</div>' +
        '<div class="field"><label for="note">Anything else? <span>(optional)</span></label>' +
          '<textarea class="input" id="note" maxlength="500" placeholder="Colour, a custom size, or a good time to call">' + esc(who.note || '') + '</textarea></div>' +
      '</section>' +

      '<section class="enq-send"><div class="sendbox">' +
        '<p class="formerr" id="formErr" hidden></p>' +
        '<button type="submit" class="btn block" id="sendBtn">Send enquiry</button>' +
        '<button type="button" class="btn wa block" id="waBtn">' + I.wa + '<span>Send on WhatsApp</span></button>' +
        '<p class="muted small">Either way, ' + esc(shop.name) + ' gets your selection and delivery location, and calls you to confirm the final price. You pay nothing now.</p>' +
      '</div></section>' +
      '</form></div></main>';

    /* --- selection --- */
    function paintItems() {
      if (!cart.length) { viewEnquiry(); return; }
      var items = core.buildItems(cart);
      $('items').innerHTML = items.map(function (it, i) {
        var d = MAK.design(it.code);
        var href = '#/d/' + it.code + '?s=' + it.sizeId + '&m=' + it.materialId;
        return '<div class="item">' + ui.stage(d, { alt: '' }) + '<div>' +
          '<div class="item-top"><a class="item-name" href="' + href + '">' + esc(it.name) + '</a>' +
            '<span class="item-price">' + rupees(it.unitPrice * it.qty) + '</span></div>' +
          '<div class="muted small">' + esc(it.sizeLabel) + ', ' + esc(it.materialName.toLowerCase()) +
            (it.qty > 1 ? ' (' + rupees(it.unitPrice) + ' each)' : '') + '</div>' +
          '<div class="item-row"><div class="qty" role="group" aria-label="Quantity">' +
            '<button type="button" data-act="minus" data-i="' + i + '" aria-label="' + (it.qty > 1 ? 'One less' : 'Remove') + '">' + (it.qty > 1 ? I.minus : I.x) + '</button>' +
            '<span aria-live="polite">' + it.qty + '</span>' +
            '<button type="button" data-act="plus" data-i="' + i + '" aria-label="One more"' + (it.qty >= 10 ? ' disabled' : '') + '>' + I.plus + '</button></div>' +
            '<button type="button" class="linkbtn muted small" data-act="remove" data-i="' + i + '">Remove</button></div>' +
          '</div></div>';
      }).join('') +
        '<div class="totalrow"><div><div class="lbl">Estimated total</div><div class="muted small">Delivery charge is confirmed on call.</div></div>' +
        ui.sticker(core.total(items), { cls: 'lg' }) + '</div>' +
        '<p style="margin-top:12px"><a class="linkbtn" href="#/">Add more furniture</a></p>';
    }
    paintItems();
    $('items').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var i = +b.dataset.i, l = cart[i]; if (!l) return;
      if (b.dataset.act === 'plus') l.qty = Math.min(10, l.qty + 1);
      else if (b.dataset.act === 'minus' && l.qty > 1) l.qty -= 1;
      else {
        var removed = cart.splice(i, 1)[0];
        ui.toast('Removed from your enquiry', 'Undo', function () {
          cart.splice(Math.min(i, cart.length), 0, removed); saveCart(); refreshCartBtn();
          if (location.hash.indexOf('#/enquiry') === 0) { if ($('items')) paintItems(); else route(); }
        }, 5000);
      }
      saveCart(); refreshCartBtn(); paintItems();
    });

    /* --- delivery location --- */
    var picker = null, revTimer = null, revSeq = 0, searchTimer = null;
    function zoomHint() {                               // a pin dropped from far out is only roughly right
      var h = $('maphint'); if (!h || !loc) return;
      var far = !!picker && picker.map.getZoom() < 15;
      h.textContent = 'Zoom in and put the pin on your building';
      h.hidden = !far;
    }
    function paintWhere() {
      var w = $('where'); if (!w) return;
      if (!loc) {
        w.className = 'where';
        w.innerHTML = I.pin + '<div><b>Delivery location not set yet</b><span class="muted small">Use one of the two options above, or drag the map.</span></div>';
      } else {
        w.className = 'where set';
        w.innerHTML = I.pin + '<div><b>Deliver here</b><span class="small">' +
          esc(loc.address || ('Pin at ' + loc.lat.toFixed(5) + ', ' + loc.lng.toFixed(5))) + '</span></div>';
        zoomHint(); $('locErr').hidden = true; $('mapbox').classList.remove('bad');
      }
    }
    function setLoc(lat, lng) {
      loc = { lat: lat, lng: lng, address: '' };
      ui.storeSet('mak.location', loc);
      paintWhere();
      clearTimeout(revTimer);
      var seq = ++revSeq;
      revTimer = setTimeout(function () {
        MAK.geo.reverse(lat, lng).then(function (addr) {
          if (seq !== revSeq || !loc) return;
          loc.address = addr; ui.storeSet('mak.location', loc); paintWhere();
        });
      }, 700);
    }
    if (MAK.geo.available()) {
      picker = MAK.geo.picker($('map'), loc ? [loc.lat, loc.lng] : shop.mapCenter, loc ? 17 : 12, function (lat, lng, byUser) {
        if (!byUser && !loc) return;                    // the map settling on its start view is not a choice
        if (!(loc && Math.abs(loc.lat - lat) < 1e-6 && Math.abs(loc.lng - lng) < 1e-6)) setLoc(lat, lng);
        zoomHint();
      });
      setTimeout(function () { if (picker) picker.resize(); }, 60);
    } else {
      $('mapbox').innerHTML = '<p class="muted" style="padding:16px">The map could not load. Check your internet connection, or use your current location above.</p>';
    }
    paintWhere();

    $('gpsBtn').addEventListener('click', function () {
      var btn = $('gpsBtn'), err = $('gpsErr'), label = btn.querySelector('span');
      err.hidden = true;
      var fail = function (msg) { err.textContent = msg; err.hidden = false; btn.disabled = false; label.textContent = 'Use my current location'; };
      if (!navigator.geolocation) { fail('This browser cannot share its location. Search for your area or drag the map instead.'); return; }
      btn.disabled = true; label.textContent = 'Finding your location…';
      navigator.geolocation.getCurrentPosition(function (p) {
        btn.disabled = false; label.textContent = 'Use my current location';
        if (picker) picker.goTo(p.coords.latitude, p.coords.longitude, 17); else setLoc(p.coords.latitude, p.coords.longitude);
      }, function (e) {
        fail(e.code === 1
          ? 'Location is switched off for this site. Search for your area or drag the map instead.'
          : 'Could not find your location. Search for your area or drag the map instead.');
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    });

    function runSearch() {
      var q = $('q').value.trim(), box = $('results');
      if (q.length < 3) { box.hidden = true; return; }
      MAK.geo.search(q, shop.mapCenter).then(function (list) {
        if (!$('q') || $('q').value.trim() !== q) return;
        box.hidden = false;
        box.innerHTML = list.length
          ? list.map(function (r, i) { return '<li><button type="button" data-i="' + i + '">' + esc(r.name) + '<span class="muted">' + esc(r.rest) + '</span></button></li>'; }).join('')
          : '<li><button type="button" disabled>No place found. Try a nearby landmark, or drag the map.</button></li>';
        box.onclick = function (e) {
          var b = e.target.closest('button[data-i]'); if (!b) return;
          var r = list[+b.dataset.i];
          box.hidden = true; $('q').value = r.name;
          if (picker) picker.goTo(r.lat, r.lng, 17); else setLoc(r.lat, r.lng);
        };
      }).catch(function () {
        box.hidden = false;
        box.innerHTML = '<li><button type="button" disabled>Search is not available right now. Drag the map instead.</button></li>';
      });
    }
    $('q').addEventListener('input', function () { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 600); });
    $('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(searchTimer); runSearch(); } });

    /* --- details --- */
    function remember() {
      who = { name: $('name').value, phone: $('phone').value, landmark: $('landmark').value, note: $('note').value };
      ui.storeSet('mak.customer', who);
    }
    ['name', 'phone', 'landmark', 'note'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        remember();
        var f = $(id).closest('.field');
        if (f.classList.contains('bad')) { f.classList.remove('bad'); f.querySelector('.err').hidden = true; }
      });
    });

    function validate() {
      var first = null;
      var mark = function (fieldId, bad) {
        var f = $(fieldId); f.classList.toggle('bad', bad); f.querySelector('.err').hidden = !bad;
        if (bad && !first) first = f;
      };
      if (!loc) { $('locErr').hidden = false; $('mapbox').classList.add('bad'); first = $('locBlock'); }
      mark('fName', !$('name').value.trim());
      mark('fPhone', !core.phoneOk(core.digits($('phone').value)));
      if (first) {
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var inp = first.querySelector('input'); if (inp && first !== $('locBlock')) inp.focus({ preventScroll: true });
      }
      return !first;
    }

    function send(source) {
      $('formErr').hidden = true;
      if (!validate()) return;
      remember();
      var input = {
        source: source,
        customer: { name: $('name').value, phone: $('phone').value },
        location: { lat: loc.lat, lng: loc.lng, address: loc.address, landmark: $('landmark').value },
        note: $('note').value,
        items: cart
      };
      // WhatsApp opens in a new tab. The tab has to be opened inside the tap itself or browsers block it.
      var win = source === 'whatsapp' ? window.open('', '_blank') : null;
      var sendBtn = $('sendBtn'), waBtn = $('waBtn');
      sendBtn.disabled = waBtn.disabled = true;
      (source === 'whatsapp' ? waBtn.querySelector('span') : sendBtn).textContent = 'Sending…';
      MAK.store.create(input).then(function (enq) {
        sent = [{ id: enq.id, key: enq.key, at: enq.createdAt }].concat(sent).slice(0, 5);
        ui.storeSet('mak.sent', sent);
        try { sessionStorage.setItem('mak.justSent', enq.id); } catch (e) { /* private mode */ }
        cart = []; saveCart();
        who.note = ''; ui.storeSet('mak.customer', who);
        if (win) {
          try { win.location.href = core.whatsappLink(shop.whatsapp, core.whatsappText(enq)); } catch (e) { /* tab was closed */ }
        }
        location.hash = '#/track/' + enq.id + '/' + enq.key;
      }).catch(function (e) {
        if (win) { try { win.close(); } catch (x) { /* ignore */ } }
        sendBtn.disabled = waBtn.disabled = false;
        sendBtn.textContent = 'Send enquiry'; waBtn.querySelector('span').textContent = 'Send on WhatsApp';
        $('formErr').textContent = e.message; $('formErr').hidden = false;
        $('formErr').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    $('enqForm').addEventListener('submit', function (e) { e.preventDefault(); send('web'); });
    $('waBtn').addEventListener('click', function () { send('whatsapp'); });

    cleanup = function () {
      clearTimeout(revTimer); clearTimeout(searchTimer); revSeq++;
      if (picker) { picker.remove(); picker = null; }
    };
  }

  /* ---------- the customer's own enquiry: sent, and where it stands now ---------- */
  function viewTrack(id, key) {
    document.title = 'Your enquiry ' + id + ' | ' + shop.name;
    var fresh = false;
    try { fresh = sessionStorage.getItem('mak.justSent') === id; } catch (e) { /* private mode */ }
    var timer = null, lastStage = null, alive = true;

    app.innerHTML = top() + '<main class="view"><div class="wrap"><div class="track" id="track"><p class="muted">Opening your enquiry…</p></div></div></main>';

    function paint(enq) {
      var box = $('track'); if (!box) return;
      var wa = core.whatsappLink(shop.whatsapp, core.whatsappText(enq));
      var viaWa = enq.source === 'whatsapp';
      var where = [enq.location.landmark, enq.location.address].filter(Boolean).join(', ') ||
        ('Pin at ' + enq.location.lat.toFixed(5) + ', ' + enq.location.lng.toFixed(5));
      var S = core.customerStages, closed = enq.stage === 'closed';
      var at = {}; enq.history.forEach(function (h) { at[h.stage] = h.at; });
      var cur = -1; S.forEach(function (s, i) { if (at[s.id] && (closed || enq.history.some(function (h) { return h.stage === s.id; }))) cur = Math.max(cur, i); });
      if (!closed) S.forEach(function (s, i) { if (s.id === enq.stage) cur = i; });
      var head;
      if (fresh && enq.stage === 'new') {
        head = '<div class="okmark">' + I.check + '</div><h1 class="h1">' + (viaWa ? 'Saved. Now send it on WhatsApp' : 'Enquiry sent') + '</h1>' +
          '<p class="lead">' + (viaWa
            ? 'WhatsApp should have opened with your message typed out. Press send there. If it did not open, use the button below.'
            : esc(shop.name) + ' will call you on ' + ui.phone(enq.customer.phone) + ' to confirm the final price and the delivery day.') + '</p>';
      } else if (closed) {
        head = '<h1 class="h1">This enquiry is closed</h1><p class="lead">Changed your mind? Call or message us and we will open it again.</p>';
      } else {
        head = '<h1 class="h1">' + esc(S[cur].label) + '</h1><p class="lead">' + esc(S[cur].now) + '</p>';
      }
      var rows = S.map(function (s, i) {
        var cls = closed ? (i <= cur ? 'done' : 'todo') : (i < cur ? 'done' : i === cur ? (s.id === 'delivered' ? 'done' : 'now') : 'todo');
        return '<li class="' + cls + '"><span class="dot">' + I.check + '</span><div><b>' + esc(s.label) + '</b>' +
          (i <= cur && at[s.id] ? '<span class="muted small">' + ui.dateTime(at[s.id]) + '</span>' : '') + '</div></li>';
      });
      if (closed) { rows = rows.slice(0, cur + 1); rows.push('<li class="shut"><span class="dot">' + I.x + '</span><div><b>Closed</b><span class="muted small">' + ui.dateTime(at.closed) + '</span></div></li>'); }

      // the furniture they asked for; the price is in the summary below, never on the photo
      var firstD = MAK.design(enq.items[0].code), more = enq.items.length - 1, worth = enq.finalPrice != null ? enq.finalPrice : enq.total;
      var shot = firstD ? '<div class="track-shot">' + ui.stage(firstD, { full: true, eager: true, alt: '' }) +
        (more > 0 ? '<p class="track-more">and ' + more + ' more in this enquiry</p>' : '') + '</div>' : '';

      box.innerHTML = '<div class="track-head">' + head + '</div>' + shot +
        (fresh && viaWa && enq.stage === 'new' ? '<a class="btn wa block track-wa" href="' + wa + '" target="_blank" rel="noopener">' + I.wa + 'Open WhatsApp</a>' : '') +
        '<ol class="progress">' + rows.join('') + '</ol>' +
        '<div class="recap"><div class="muted small">Enquiry ' + esc(enq.id) + '</div>' +
          enq.items.map(function (it) {
            return '<div class="ln"><div><b>' + esc(it.name) + (it.qty > 1 ? ' × ' + it.qty : '') + '</b>' +
              '<div class="muted small">' + esc(it.sizeLabel) + ', ' + esc(it.materialName.toLowerCase()) + ', ' + it.code + '</div></div>' +
              '<div style="white-space:nowrap">' + rupees(it.unitPrice * it.qty) + '</div></div>';
          }).join('') +
          '<hr><div class="ln"><b>' + (enq.finalPrice != null ? 'Final price agreed' : 'Estimated total') + '</b>' +
            '<b style="white-space:nowrap">' + rupees(worth) + '</b></div>' +
          '<hr><div><b style="font-weight:700">Deliver to</b><div class="muted small">' + esc(where) + '</div></div>' +
        '</div>' +
        '<div class="actions">' +
          (fresh && viaWa && enq.stage === 'new' ? '' : '<a class="btn wa block" href="' + wa + '" target="_blank" rel="noopener">' + I.wa + 'WhatsApp us</a>') +
          '<a class="btn line block" href="tel:+91' + shop.phone + '">' + I.phone + 'Call ' + shop.phoneDisplay + '</a>' +
          '<a class="btn soft block" href="#/">Back to the shop</a>' +
        '</div>' +
        '<p class="muted small track-keep">Keep this page. It shows where your enquiry stands, and it updates on its own.</p>';
    }
    function load() {
      return MAK.store.track(id, key).then(function (enq) {
        if (!alive) return;
        var sig = enq.stage + '|' + enq.finalPrice + '|' + enq.history.length;
        if (sig !== lastStage) { if (lastStage !== null) fresh = false; lastStage = sig; paint(enq); }
      });
    }
    load().catch(function (e) {
      if (!alive || !$('track')) return;
      $('track').innerHTML = '<h1 class="h1">We could not open this enquiry</h1><p class="lead">' + esc(e.message) + '</p><a class="btn" href="#/">Back to the shop</a>';
    });
    timer = setInterval(function () { if (!document.hidden) load().catch(function () { /* try again on the next turn */ }); }, 8000);
    cleanup = function () { alive = false; clearInterval(timer); };
  }

  /* ---------- router ---------- */
  var lastKind = '', lastHash = '';
  function parse() {
    var h = location.hash.replace(/^#/, '') || '/';
    var bits = h.split('?'), parts = bits[0].split('/').filter(Boolean), params = {};
    (bits[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) params[p[0]] = decodeURIComponent(p[1] || ''); });
    return { parts: parts, params: params };
  }
  function route() {
    var r = parse(), p = r.parts, kind = p[0] || 'home';
    if (cleanup) { cleanup(); cleanup = null; }
    var sheet = document.querySelector('.sheet-bg'); if (sheet) sheet.remove();
    var restore = 0;
    if (kind === 'c' && MAK.cat(p[1])) { if (lastKind === 'd') restore = scrolls[p[1]] || 0; viewCategory(p[1]); }
    else if (kind === 'd' && MAK.design(p[1])) viewDesign(p[1], r.params);
    else if (kind === 'enquiry') viewEnquiry();
    else if (kind === 'track' && p[1] && p[2]) viewTrack(p[1], p[2]);
    else { kind = 'home'; viewHome(); }
    document.body.classList.toggle('home', kind === 'home');
    lastKind = kind; lastHash = location.hash;
    window.scrollTo(0, restore);
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('scroll', function () {
    if (lastKind !== 'c' || lastHash !== location.hash) return;   // only while a category page is the one on screen
    scrolls[parse().parts[1]] = window.scrollY;
  }, { passive: true });
  // The owner's own prices are laid over the catalogue before anything is shown, and looked up again as the
  // customer moves around, so a price the owner changes reaches a shop page that is already open.
  var catSig = '', catAt = 0;
  function freshen() {
    if (Date.now() - catAt < 8000) return;
    catAt = Date.now();
    MAK.store.catalog().then(function (o) {
      var sig = JSON.stringify(o);
      if (sig === catSig) return;
      catSig = sig;
      if (lastKind === 'home' || lastKind === 'c' || lastKind === 'd') { var y = window.scrollY; route(); window.scrollTo(0, y); }
    });
  }
  window.addEventListener('hashchange', function () { route(); freshen(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) freshen(); });
  MAK.store.catalog().then(function (o) { catSig = JSON.stringify(o); catAt = Date.now(); route(); });
})();
