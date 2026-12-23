/* The delivery-location picker: a map that moves under a fixed pin, plus address lookup.
   Map tiles and address lookup come from OpenStreetMap (free, fine for a prototype;
   a live shop should use a paid maps key for reliability). */
window.MAK = window.MAK || {};

(function () {
  var NOMINATIM = 'https://nominatim.openstreetmap.org';

  function shortAddress(j) {
    var a = (j && j.address) || {};
    var parts = [
      a.road || a.pedestrian || a.residential || a.neighbourhood,
      a.suburb || a.city_district || a.village || a.town,
      a.city || a.state_district || a.county,
      a.postcode
    ].filter(Boolean);
    var seen = {};
    parts = parts.filter(function (p) { if (seen[p]) return false; seen[p] = 1; return true; });
    return parts.length ? parts.join(', ') : ((j && j.display_name) || '');
  }

  MAK.geo = {
    available: function () { return typeof L !== 'undefined'; },

    reverse: function (lat, lng) {
      return fetch(NOMINATIM + '/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=' + lat + '&lon=' + lng)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return j ? shortAddress(j) : ''; })
        .catch(function () { return ''; });
    },

    search: function (q, near) {
      var box = '';
      if (near) {          // prefer results around the shop's city, without excluding others
        var d = 0.6;
        box = '&viewbox=' + (near[1] - d) + ',' + (near[0] + d) + ',' + (near[1] + d) + ',' + (near[0] - d);
      }
      return fetch(NOMINATIM + '/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=in&accept-language=en' + box + '&q=' + encodeURIComponent(q))
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (list) {
          return list.map(function (j) {
            var name = j.name || String(j.display_name).split(',')[0];
            var rest = String(j.display_name).split(',').slice(1, 4).join(',').trim();
            return { lat: Number(j.lat), lng: Number(j.lon), name: name, rest: rest };
          });
        });
    },

    /* Make the map. onPick(lat, lng, byUser) is called whenever the pin's position changes. */
    picker: function (el, start, zoom, onPick) {
      var map = L.map(el, { zoomControl: true, attributionControl: true, tap: true }).setView(start, zoom);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; OpenStreetMap'
      }).addTo(map);
      map.attributionControl.setPrefix(false);
      var box = el.parentNode;
      var byUser = false;
      map.on('dragstart', function () { byUser = true; box.classList.add('moving'); });
      map.on('click', function (e) { byUser = true; map.panTo(e.latlng); });
      map.on('moveend', function () {
        box.classList.remove('moving');
        var c = map.getCenter();
        onPick(c.lat, c.lng, byUser);
        byUser = false;
      });
      return {
        map: map,
        goTo: function (lat, lng, z) {
          byUser = true;
          map.setView([lat, lng], z || 17, { animate: true });
          // if the map was already exactly there, no move event fires, so report the position ourselves
          setTimeout(function () { if (byUser) { byUser = false; onPick(lat, lng, true); } }, 700);
        },
        center: function () { var c = map.getCenter(); return { lat: c.lat, lng: c.lng }; },
        resize: function () { map.invalidateSize(); },
        remove: function () { map.remove(); }
      };
    },

    /* A small, non-interactive map for showing one location (owner page). */
    still: function (el, lat, lng) {
      var map = L.map(el, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false,
        boxZoom: false, keyboard: false, touchZoom: false, attributionControl: true }).setView([lat, lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
      map.attributionControl.setPrefix(false);
      return map;
    }
  };
})();
