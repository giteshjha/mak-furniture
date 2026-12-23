/* Shop settings. Everything a non-developer may need to change lives in this file and catalog.js. */
window.MAK = window.MAK || {};

MAK.shop = {
  name: 'MAK Furniture',
  phone: '8431219352',            // from the price stickers on the shop's own photos
  phoneDisplay: '84312 19352',
  whatsapp: '918431219352',       // country code + number, no plus sign
  // ASSUMPTION: the shop's city is not written anywhere in the source photos.
  // It is only used as the map's starting view and for the sample enquiries.
  city: 'Bengaluru',
  mapCenter: [12.9716, 77.5946],
  demoPin: '1234'                 // shown on the owner login screen while this is a prototype
};

/* Materials. The first one in each list is the base price and is always selected by default.
   factor multiplies the base price; the result is rounded to the nearest 500.
   The base prices are the shop's. The other two factors are SAMPLE values until the shop gives its own. */
MAK.materials = {
  wood: [
    { id: 'eng',  name: 'Engineered wood', note: 'Laminate finish. The budget choice.', factor: 1,   swatch: 'eng' },
    { id: 'ply',  name: 'Plywood',         note: 'Stronger board, holds screws better.',  factor: 1.4, swatch: 'ply' },
    { id: 'teak', name: 'Teak wood',       note: 'Solid wood. Heaviest and longest lasting.', factor: 2.2, swatch: 'teak' }
  ],
  sofa: [
    { id: 'std',  name: 'Standard frame',  note: 'As in the photo.',                factor: 1,    swatch: 'std' },
    { id: 'sal',  name: 'Sal wood frame',  note: 'Hardwood frame, heavier build.',  factor: 1.15, swatch: 'sal' },
    { id: 'teak', name: 'Teak wood frame', note: 'Solid teak frame.',               factor: 1.35, swatch: 'teak' }
  ]
};

/* Enquiry lifecycle, in order. "closed" is the exit for enquiries that did not become an order. */
MAK.stages = [
  { id: 'new',       label: 'New',             next: 'Mark as contacted',  done: 'Enquiry received' },
  { id: 'contacted', label: 'Contacted',       next: 'Order confirmed',    done: 'Customer contacted' },
  { id: 'confirmed', label: 'Order confirmed', next: 'Mark as delivered',  done: 'Order confirmed' },
  { id: 'delivered', label: 'Delivered',       next: null,                 done: 'Delivered' }
];
MAK.closeReasons = ['Could not reach customer', 'Price too high', 'Bought elsewhere', 'Outside delivery area', 'Other'];
