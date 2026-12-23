/* The catalogue. Prices here are for the base material (the first one in MAK.materials).
   priced: 'shop'   = read from the price stickers on the shop's own photos.
   priced: 'sample' = the shop's photos carry no price, so these are placeholders to be replaced. */
window.MAK = window.MAK || {};

(function () {
  var round500 = function (n) { return Math.round(n / 500) * 500; };

  // Size lists
  var BED = function (queen, king) {
    return [
      { id: 'queen', label: 'Queen', sub: '5 × 6.5 ft', price: queen, bed: [5, 6.5] },
      { id: 'king',  label: 'King',  sub: '6 × 6.5 ft', price: king,  bed: [6, 6.5] }
    ];
  };
  var SEATS = {
    s3:   { id: 's3',   label: '3 seater',         sub: 'One sofa, seats 3',     seats: [3] },
    s32:  { id: 's32',  label: '3 + 2 seater',     sub: 'Two sofas, seats 5',    seats: [3, 2] },
    s311: { id: 's311', label: '3 + 1 + 1 seater', sub: 'Sofa and two chairs, seats 5', seats: [3, 1, 1] }
  };
  var SOFA = function (prices) {           // { s3: 15000, s32: 25000 }
    return Object.keys(prices).map(function (k) {
      return { id: k, label: SEATS[k].label, sub: SEATS[k].sub, price: prices[k], seats: SEATS[k].seats };
    });
  };
  var CORNER = function (price) {
    return [{ id: 'l6', label: '3 + 2 + corner', sub: 'L-shape, seats 6', price: price, corner: true }];
  };
  var WIDTHS = function (base, widths) {   // sample pricing: each step up in width adds 15%
    return widths.map(function (w, i) {
      return { id: 'w' + i, label: w + ' ft wide', sub: '', price: round500(base * (1 + 0.15 * i)), ft: w, ftMax: widths[widths.length - 1] };
    });
  };

  MAK.categories = [
    { id: 'beds',            name: 'Beds',            one: 'bed',            family: 'wood', sizeLabel: 'Size',    priced: 'shop',
      cover: 'BD-06', types: ['Without storage', 'Bottom storage', 'Head and bottom storage', 'Cushion headboard', 'Upholstered'] },
    { id: 'sofa-sets',       name: 'Sofa sets',       one: 'sofa set',       family: 'sofa', sizeLabel: 'Seating', priced: 'shop',   cover: 'SS-02' },
    { id: 'corner-sofas',    name: 'Corner sofas',    one: 'corner sofa',    family: 'sofa', sizeLabel: 'Seating', priced: 'shop',   cover: 'CS-02' },
    { id: 'tv-units',        name: 'TV units',        one: 'TV unit',        family: 'wood', sizeLabel: 'Size',    priced: 'sample', cover: 'TV-06' },
    { id: 'dressing-tables', name: 'Dressing tables', one: 'dressing table', family: 'wood', sizeLabel: 'Size',    priced: 'sample', cover: 'DT-04' },
    { id: 'tables',          name: 'Office and study tables', short: 'Tables', one: 'table',  family: 'wood', sizeLabel: 'Size',    priced: 'sample', cover: 'TB-04' },
    { id: 'shoe-racks',      name: 'Shoe racks',      one: 'shoe rack',      family: 'wood', sizeLabel: 'Size',    priced: 'sample', cover: 'SR-06' },
    { id: 'crockery-units',  name: 'Crockery units',  one: 'crockery unit',  family: 'wood', sizeLabel: 'Size',    priced: 'sample', cover: 'CU-04' },
    { id: 'bookshelves',     name: 'Bookshelves',     one: 'bookshelf',      family: 'wood', sizeLabel: 'Size',    priced: 'sample', cover: 'BS-02' }
  ];

  var D = [];
  var add = function (cat, code, name, sizes, type) {
    D.push({ cat: cat, code: code, name: name, sizes: sizes, type: type || '' });
  };

  /* Beds: shop prices. King is 1,000 more than Queen on every sticker. */
  add('beds', 'BD-01', 'Round-cut panel bed',        BED(7500, 8500),   'Without storage');
  add('beds', 'BD-02', 'Striped panel bed',          BED(7500, 8500),   'Without storage');
  add('beds', 'BD-03', 'Plain panel bed',            BED(7500, 8500),   'Without storage');
  add('beds', 'BD-04', 'Chequered inlay bed',        BED(7500, 8500),   'Without storage');
  add('beds', 'BD-05', 'Steel-inlay storage bed',    BED(10000, 11000), 'Bottom storage');
  add('beds', 'BD-06', 'Arch storage bed',           BED(10000, 11000), 'Bottom storage');
  add('beds', 'BD-07', 'Chevron storage bed',        BED(10000, 11000), 'Bottom storage');
  add('beds', 'BD-08', 'Sunburst headboard bed',     BED(11500, 12500), 'Head and bottom storage');
  add('beds', 'BD-09', 'Oak-finish drawer bed',      BED(11500, 12500), 'Head and bottom storage');
  add('beds', 'BD-10', 'Carved arch storage bed',    BED(11500, 12500), 'Head and bottom storage');  // no sticker on this photo; price taken from the same sheet
  add('beds', 'BD-11', 'Panel cushion bed',          BED(12000, 13000), 'Cushion headboard');
  add('beds', 'BD-12', 'Tufted crown cushion bed',   BED(11500, 12500), 'Cushion headboard');
  add('beds', 'BD-13', 'Tall panel cushion bed',     BED(13000, 14000), 'Cushion headboard');
  add('beds', 'BD-14', 'Blue upholstered bed',       BED(16500, 17500), 'Upholstered');
  add('beds', 'BD-15', 'Teal wingback bed',          BED(22000, 23000), 'Upholstered');
  add('beds', 'BD-16', 'Grey upholstered bed',       BED(22000, 23000), 'Upholstered');

  /* Sofa sets: shop prices, only the seatings the shop has priced for each design. */
  add('sofa-sets', 'SS-01', 'Emerald quilted sofa',      SOFA({ s3: 15000, s32: 25000 }));
  add('sofa-sets', 'SS-02', 'Cream fluted sofa',         SOFA({ s3: 15000, s32: 25000 }));
  add('sofa-sets', 'SS-03', 'Royal blue Chesterfield',   SOFA({ s3: 18000, s32: 30000 }));
  add('sofa-sets', 'SS-04', 'Slate roll-arm sofa',       SOFA({ s3: 15000, s32: 25000 }));
  add('sofa-sets', 'SS-05', 'Navy button-back sofa',     SOFA({ s3: 15000, s32: 27000 }));
  add('sofa-sets', 'SS-06', 'Denim roll-arm sofa',       SOFA({ s3: 15000, s311: 25000 }));
  add('sofa-sets', 'SS-07', 'Sky blue high-back sofa',   SOFA({ s32: 35000 }));
  add('sofa-sets', 'SS-08', 'Mustard shell-back sofa',   SOFA({ s32: 27000 }));
  add('sofa-sets', 'SS-09', 'Ivory button-back sofa',    SOFA({ s32: 27000 }));
  add('sofa-sets', 'SS-10', 'Sunflower tufted sofa',     SOFA({ s32: 25000 }));
  add('sofa-sets', 'SS-11', 'Tan leatherette sofa',      SOFA({ s311: 20000 }));
  add('sofa-sets', 'SS-12', 'Grey fluted sofa',          SOFA({ s311: 26000 }));
  add('sofa-sets', 'SS-13', 'Teal box sofa',             SOFA({ s311: 21000 }));

  /* Corner sofas: shop prices. */
  add('corner-sofas', 'CS-01', 'Pearl quilted corner sofa',      CORNER(30000));
  add('corner-sofas', 'CS-02', 'Maroon velvet corner sofa',      CORNER(30000));
  add('corner-sofas', 'CS-03', 'Cognac leatherette corner sofa', CORNER(30000));
  add('corner-sofas', 'CS-04', 'Teal leatherette corner sofa',   CORNER(30000));
  add('corner-sofas', 'CS-05', 'Royal blue corner sofa',         CORNER(30000));
  add('corner-sofas', 'CS-06', 'Peacock velvet corner sofa',     CORNER(30000));
  add('corner-sofas', 'CS-07', 'Cream headrest corner sofa',     CORNER(30000));
  add('corner-sofas', 'CS-08', 'Silver grey corner sofa',        CORNER(30000));
  add('corner-sofas', 'CS-09', 'Charcoal corner sofa',           CORNER(35000));
  add('corner-sofas', 'CS-10', 'Chestnut headrest corner sofa',  CORNER(35000));
  add('corner-sofas', 'CS-11', 'Mocha corner sofa',              CORNER(40000));
  add('corner-sofas', 'CS-12', 'Sage leatherette corner sofa',   CORNER(40000));
  add('corner-sofas', 'CS-13', 'Tan Chesterfield corner sofa',   CORNER(45000));

  /* Everything below: SAMPLE prices and sizes. The shop's photos for these carry no price. */
  var TVW = [4, 5, 6], SRW = [2, 2.5, 3], DTW = [1.5, 2], TBW = [3, 4, 5], BSW = [2.5, 3, 4], CUW = [2.5, 3, 4];

  add('tv-units', 'TV-01', 'Wall unit with side shelves',        WIDTHS(10500, TVW));
  add('tv-units', 'TV-02', 'Honey-finish TV unit',               WIDTHS(9500, TVW));
  add('tv-units', 'TV-03', 'Wenge TV unit with back panel',      WIDTHS(9500, TVW));
  add('tv-units', 'TV-04', 'TV stand with glass tower',          WIDTHS(8500, TVW));
  add('tv-units', 'TV-05', 'Two-tone unit with glass tower',     WIDTHS(12000, TVW));
  add('tv-units', 'TV-06', 'Wide wall unit with drawers',        WIDTHS(12500, TVW));
  add('tv-units', 'TV-07', 'Low TV cabinet with drawer',         WIDTHS(5500, TVW));
  add('tv-units', 'TV-08', 'Full wall unit',                     WIDTHS(13500, TVW));

  add('dressing-tables', 'DT-01', 'Mirror with cabinet and drawers',  WIDTHS(7500, DTW));
  add('dressing-tables', 'DT-02', 'Slim dressing table',              WIDTHS(5500, DTW));
  add('dressing-tables', 'DT-03', 'Arched-mirror dressing table',     WIDTHS(6500, DTW));
  add('dressing-tables', 'DT-04', 'Dressing table with side shelves', WIDTHS(7500, DTW));
  add('dressing-tables', 'DT-05', 'Tall dressing table',              WIDTHS(6000, DTW));
  add('dressing-tables', 'DT-06', 'Crown-top dressing table',         WIDTHS(6500, DTW));
  add('dressing-tables', 'DT-07', 'Full-length mirror unit',          WIDTHS(5500, DTW));
  add('dressing-tables', 'DT-08', 'Wardrobe with dressing mirror',    WIDTHS(9500, DTW));

  add('tables', 'TB-01', 'Office table with three drawers',   WIDTHS(5500, TBW));
  add('tables', 'TB-02', 'Computer table with keyboard tray', WIDTHS(4000, TBW));
  add('tables', 'TB-03', 'White office table with locker',    WIDTHS(5000, TBW));
  add('tables', 'TB-04', 'Executive table, drawers both sides', WIDTHS(8500, TBW));
  add('tables', 'TB-05', 'Study table with bookshelf',        WIDTHS(8500, TBW));
  add('tables', 'TB-06', 'Walnut office table',               WIDTHS(7500, TBW));
  add('tables', 'TB-07', 'Conference table',                  WIDTHS(16000, [6, 8]));
  add('tables', 'TB-08', 'Wide office table with locker',     WIDTHS(6000, TBW));

  add('shoe-racks', 'SR-01', 'Two-door shoe rack with drawer',    WIDTHS(4500, SRW));
  add('shoe-racks', 'SR-02', 'Black shoe cabinet',                WIDTHS(4500, SRW));
  add('shoe-racks', 'SR-03', 'Walnut two-door shoe cabinet',      WIDTHS(4000, SRW));
  add('shoe-racks', 'SR-04', 'Tall shoe rack with top drawer',    WIDTHS(5500, SRW));
  add('shoe-racks', 'SR-05', 'Open shoe rack',                    WIDTHS(3500, SRW));
  add('shoe-racks', 'SR-06', 'Three-door ventilated cabinet',     WIDTHS(5500, SRW));
  add('shoe-racks', 'SR-07', 'Louvred three-door cabinet',        WIDTHS(6000, SRW));
  add('shoe-racks', 'SR-08', 'Large shoe rack with side shelves', WIDTHS(7500, SRW));

  add('crockery-units', 'CU-01', 'Two-door unit with drawers',      WIDTHS(7500, CUW));
  add('crockery-units', 'CU-02', 'Walnut three-door unit',          WIDTHS(10500, CUW));
  add('crockery-units', 'CU-03', 'White three-door unit',           WIDTHS(11000, CUW));
  add('crockery-units', 'CU-04', 'Honey-finish two-door unit',      WIDTHS(8000, CUW));
  add('crockery-units', 'CU-05', 'Tall unit with lower cabinet',    WIDTHS(8500, CUW));
  add('crockery-units', 'CU-06', 'Three-door unit with drawers',    WIDTHS(11500, CUW));
  add('crockery-units', 'CU-07', 'Kitchen hutch with oven shelf',   WIDTHS(9000, CUW));
  add('crockery-units', 'CU-08', 'Tall glass-door unit',            WIDTHS(7500, CUW));

  add('bookshelves', 'BS-01', 'Bookshelf with drawers and cabinet', WIDTHS(7000, BSW));
  add('bookshelves', 'BS-02', 'Low wide bookshelf',                 WIDTHS(6500, BSW));
  add('bookshelves', 'BS-03', 'Display shelf with drawers',         WIDTHS(7500, BSW));
  add('bookshelves', 'BS-04', 'White bookshelf with cabinet',       WIDTHS(7500, BSW));
  add('bookshelves', 'BS-05', 'Open cube bookshelf',                WIDTHS(6000, BSW));
  add('bookshelves', 'BS-06', 'Tall open bookshelf',                WIDTHS(5500, BSW));

  MAK.designs = D;

  /* ---------- Lookups ---------- */
  MAK.cat = function (id) { return MAK.categories.filter(function (c) { return c.id === id; })[0]; };
  MAK.design = function (code) { return D.filter(function (d) { return d.code === code; })[0]; };
  MAK.designsIn = function (catId, withHidden) {
    return D.filter(function (d) { return d.cat === catId && (withHidden || !d.hidden); });
  };
  MAK.materialsFor = function (design) { return MAK.materials[MAK.cat(design.cat).family]; };
  // Studio cut-out of the design (transparent background). The list of sizes is in photos.js.
  MAK.img = function (design, thumb) { return 'img/' + design.cat + '/' + design.code + (thumb ? '_t' : '') + '.webp'; };

  /* ---------- The one pricing rule ---------- */
  // Base price of the size × material factor, to the nearest 500. Nothing else calculates a price.
  MAK.price = function (design, sizeId, materialId) {
    var size = design.sizes.filter(function (s) { return s.id === sizeId; })[0] || design.sizes[0];
    var mat = MAK.materialsFor(design).filter(function (m) { return m.id === materialId; })[0] || MAK.materialsFor(design)[0];
    return round500(size.price * mat.factor);
  };
  // The size and material that give the lowest price. This is what a design opens on.
  MAK.cheapest = function (design) {
    var best = null;
    design.sizes.forEach(function (s) {
      MAK.materialsFor(design).forEach(function (m) {
        var p = MAK.price(design, s.id, m.id);
        if (!best || p < best.price) best = { s: s.id, m: m.id, price: p };
      });
    });
    return best;
  };
  MAK.fromPrice = function (design) { return MAK.cheapest(design).price; };
  MAK.catFromPrice = function (catId) {
    return Math.min.apply(null, MAK.designsIn(catId).map(MAK.fromPrice));
  };
  MAK.rupees = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };

  /* ---------- What the home page opens on ----------
     One design from each category: the cheapest one, at its lowest price. The list runs from the shop's
     lowest price upwards, so the first thing a visitor sees is the cheapest furniture in the shop.
     When several designs in a category share the lowest price, the one named in FRONT is shown (better photo). */
  var FRONT = ['BD-02', 'SS-02', 'CS-02', 'DT-07', 'CU-08'];
  MAK.lowestFirst = function () {
    return MAK.categories.map(function (c) {
      var list = MAK.designsIn(c.id);
      if (!list.length) return null;
      var low = Math.min.apply(null, list.map(MAK.fromPrice));
      var tied = list.filter(function (d) { return MAK.fromPrice(d) === low; });
      var front = tied.filter(function (d) { return FRONT.indexOf(d.code) >= 0; })[0];
      return { cat: c, design: front || tied[0], price: low, count: list.length };
    }).filter(Boolean).sort(function (a, b) { return a.price - b.price; });
  };

  /* ---------- The shop owner's own prices ----------
     The owner page can change any price, the extra cost of a material, and hide a design.
     Those changes are kept apart from this file (data/catalog.json on the server) and laid over it here:
       { prices: { 'BD-01': { queen: 8000 } }, factors: { wood: { ply: 1.5 } }, hidden: { 'BD-02': true } } */
  var BASE = { prices: {}, factors: {} };
  D.forEach(function (d) { BASE.prices[d.code] = {}; d.sizes.forEach(function (s) { BASE.prices[d.code][s.id] = s.price; }); });
  Object.keys(MAK.materials).forEach(function (f) {
    BASE.factors[f] = {}; MAK.materials[f].forEach(function (m) { BASE.factors[f][m.id] = m.factor; });
  });
  MAK.basePrices = BASE;

  // Keep only what is valid: known designs and sizes, prices of 500 to 10,00,000, extra cost of 0% to 400%.
  MAK.cleanOverrides = function (o) {
    o = o || {};
    var out = { prices: {}, factors: {}, hidden: {} };
    Object.keys(o.prices || {}).forEach(function (code) {
      if (!BASE.prices[code]) return;
      Object.keys(o.prices[code] || {}).forEach(function (sid) {
        var n = Math.round(Number(o.prices[code][sid]));
        if (BASE.prices[code][sid] == null || !isFinite(n) || n < 500 || n > 1000000) return;
        if (n === BASE.prices[code][sid]) return;
        (out.prices[code] = out.prices[code] || {})[sid] = n;
      });
    });
    Object.keys(o.factors || {}).forEach(function (f) {
      if (!BASE.factors[f]) return;
      Object.keys(o.factors[f] || {}).forEach(function (mid) {
        var n = Math.round(Number(o.factors[f][mid]) * 100) / 100;
        var first = MAK.materials[f][0].id;
        if (BASE.factors[f][mid] == null || mid === first || !isFinite(n) || n < 1 || n > 5) return;
        if (n === BASE.factors[f][mid]) return;
        (out.factors[f] = out.factors[f] || {})[mid] = n;
      });
    });
    Object.keys(o.hidden || {}).forEach(function (code) { if (BASE.prices[code] && o.hidden[code]) out.hidden[code] = true; });
    return out;
  };
  MAK.applyOverrides = function (o) {
    o = MAK.cleanOverrides(o);
    D.forEach(function (d) {
      d.hidden = !!o.hidden[d.code];
      d.sizes.forEach(function (s) {
        var p = o.prices[d.code] && o.prices[d.code][s.id];
        s.price = p != null ? p : BASE.prices[d.code][s.id];
      });
    });
    Object.keys(MAK.materials).forEach(function (f) {
      MAK.materials[f].forEach(function (m) {
        var v = o.factors[f] && o.factors[f][m.id];
        m.factor = v != null ? v : BASE.factors[f][m.id];
      });
    });
    MAK.overrides = o;
    return o;
  };
  MAK.overrides = { prices: {}, factors: {}, hidden: {} };
})();
