/* Where enquiries are kept. Uses the server (server.js) when the page is served by it.
   If there is no server (the files were opened directly or put on a static host), it falls back to this
   browser's own storage, using the same rules from core.js, so the demo still works on one device. */
window.MAK = window.MAK || {};

(function () {
  var KEY = 'mak.enquiries', CAT_KEY = 'mak.catalog';
  var mode = null;                       // 'server' | 'local'

  function detect() {
    if (mode) return Promise.resolve(mode);
    if (location.protocol === 'file:') { mode = 'local'; return Promise.resolve(mode); }
    return fetch('api/health', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { mode = j && j.ok ? 'server' : 'local'; return mode; })
      .catch(function () { mode = 'local'; return mode; });
  }

  function call(method, url, body, pin) {
    var headers = { 'Content-Type': 'application/json' };
    if (pin) headers['x-pin'] = pin;
    return fetch(url, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(j.error || 'Something went wrong. Try again.'); e.status = r.status; throw e; }
          return j;
        });
      }, function () {
        throw new Error('No connection to the shop right now. Check your internet and try again.');
      });
  }

  function localLoad() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    if (!Array.isArray(raw)) { raw = MAK.core.seed(Date.now()); localSave(raw); }
    var added = false;                       // enquiries saved before tracking links existed get a key now
    raw.forEach(function (e) { if (!e.key) { e.key = MAK.core.newKey(); added = true; } });
    if (added) localSave(raw);
    return raw;
  }
  function localSave(list) { localStorage.setItem(KEY, JSON.stringify(list)); }
  function pinOk(pin) {
    if (pin !== MAK.shop.demoPin) { var e = new Error('Wrong PIN.'); e.status = 401; throw e; }
  }
  var wrap = function (fn) { return new Promise(function (res, rej) { try { res(fn()); } catch (e) { rej(e); } }); };

  MAK.store = {
    mode: function () { return detect(); },

    create: function (input) {
      return detect().then(function (m) {
        if (m === 'server') return call('POST', 'api/enquiries', input);
        return wrap(function () {
          var list = localLoad();
          var enq = MAK.core.newEnquiry(input, MAK.core.nextId(list), Date.now());
          list.push(enq); localSave(list);
          return MAK.core.customerView(enq);
        });
      });
    },

    /* A customer's own enquiry, by the id and key in their tracking link. */
    track: function (id, key) {
      return detect().then(function (m) {
        if (m === 'server') return call('GET', 'api/track/' + encodeURIComponent(id) + '?k=' + encodeURIComponent(key));
        return wrap(function () {
          var enq = localLoad().filter(function (e) { return e.id === id && e.key === key; })[0];
          if (!enq) throw new Error('This tracking link is not valid.');
          return MAK.core.customerView(enq);
        });
      });
    },

    /* The owner's own prices. Read by the shop before it shows anything; changed from the owner page. */
    catalog: function () {
      return detect().then(function (m) {
        if (m === 'server') return call('GET', 'api/catalog');
        return wrap(function () { try { return JSON.parse(localStorage.getItem(CAT_KEY)) || {}; } catch (e) { return {}; } });
      }).then(function (o) { return MAK.applyOverrides(o); }, function () { return MAK.applyOverrides({}); });
    },
    saveCatalog: function (o, pin) {
      return detect().then(function (m) {
        if (m === 'server') return call('PUT', 'api/catalog', o, pin);
        return wrap(function () { pinOk(pin); var c = MAK.cleanOverrides(o); localStorage.setItem(CAT_KEY, JSON.stringify(c)); return c; });
      }).then(function (o) { return MAK.applyOverrides(o); });
    },

    login: function (pin) {
      return detect().then(function (m) {
        if (m === 'server') return call('POST', 'api/login', { pin: pin });
        return wrap(function () { pinOk(pin); return { ok: true }; });
      });
    },

    list: function (pin) {
      return detect().then(function (m) {
        if (m === 'server') return call('GET', 'api/enquiries', null, pin);
        return wrap(function () {
          pinOk(pin);
          return localLoad().sort(function (a, b) { return b.createdAt - a.createdAt; });
        });
      });
    },

    update: function (id, patch, pin) {
      return detect().then(function (m) {
        if (m === 'server') return call('PATCH', 'api/enquiries/' + encodeURIComponent(id), patch, pin);
        return wrap(function () {
          pinOk(pin);
          var list = localLoad();
          var enq = list.filter(function (e) { return e.id === id; })[0];
          if (!enq) throw new Error('Enquiry not found.');
          MAK.core.applyPatch(enq, patch, Date.now());
          localSave(list);
          return enq;
        });
      });
    },

    clearSamples: function (pin) {
      return detect().then(function (m) {
        if (m === 'server') return call('DELETE', 'api/enquiries/samples', null, pin);
        return wrap(function () {
          pinOk(pin);
          localSave(localLoad().filter(function (e) { return !e.sample; }));
          return { ok: true };
        });
      });
    }
  };
})();
