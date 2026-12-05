/*! BC International Logistics — site scripts (vanilla JS, no dependencies) */
(function () {
  'use strict';

  var doc = document;
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var $ = function (sel, root) { return (root || doc).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------
   * Mobile menu
   * ------------------------------------------------------------------ */
  var burger = $('.burger');
  var mobileNav = $('[data-when="menuOpen"]');

  function setMenu(open) {
    if (!burger || !mobileNav) return;
    mobileNav.hidden = !open;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  /* ------------------------------------------------------------------
   * Quote dialog
   * ------------------------------------------------------------------ */
  var dialog = $('[data-when="popOn"]');
  var dialogForm = $('[data-when="popForm"]');
  var dialogSent = $('[data-when="popSent"]');
  var lastFocus = null;

  function openDialog() {
    if (!dialog) return;
    lastFocus = doc.activeElement;
    dialogForm.hidden = false;
    dialogSent.hidden = true;
    dialog.hidden = false;
    var first = dialog.querySelector('input, select, textarea') || dialog.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }

  function closeDialog() {
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------
   * Forms (quote dialog + footer contact form)
   * Put a form endpoint (e.g. Formspree) in data-endpoint to receive submissions.
   * ------------------------------------------------------------------ */
  function sendForm(form, done) {
    var endpoint = form.getAttribute('data-endpoint');
    if (!endpoint) { done(); return; }
    fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function () { form.reset(); done(); })
      .catch(function () { done(); });
  }

  var contactForm = $('[data-when="cfForm"]');
  var contactSent = $('[data-when="cfSent"]');

  doc.addEventListener('submit', function (e) {
    var form = e.target;
    var action = form.getAttribute('data-action');
    if (!action) return;
    e.preventDefault();
    if (action === 'submit-quote') {
      sendForm(form, function () {
        dialogForm.hidden = true;
        dialogSent.hidden = false;
        var btn = dialogSent.querySelector('button');
        if (btn) btn.focus({ preventScroll: true });
      });
    } else if (action === 'submit-contact') {
      sendForm(form, function () {
        contactForm.hidden = true;
        contactSent.hidden = false;
      });
    } else if (action === 'track') {
      trackVin(form);
    }
  });

  /* ------------------------------------------------------------------
   * VIN tracker (demo: shows the entered VIN on the example timeline)
   * ------------------------------------------------------------------ */
  function trackVin(form) {
    var vin = String(form.elements.vin.value || '').trim().toUpperCase();
    var label = $('[data-t="vinLabel"]');
    var shown = $('[data-t="vinShown"]');
    if (label) label.textContent = vin ? 'Shipment' : 'Example shipment';
    if (shown) shown.textContent = 'VIN ' + (vin || '1HGBH41JXMN109186');
  }

  /* ------------------------------------------------------------------
   * Clicks
   * ------------------------------------------------------------------ */
  doc.addEventListener('click', function (e) {
    var pick = e.target.closest('[data-pick]');
    if (pick) { onPick(pick.getAttribute('data-pick')); return; }
    var target = e.target.closest('[data-action]');
    if (!target || target.tagName === 'FORM') return;
    var action = target.getAttribute('data-action');
    // clicks inside the dialog card must not close it
    if (action === 'close-pop' && target === dialog && e.target.closest('[data-stop]')) return;
    switch (action) {
      case 'open-pop': e.preventDefault(); openDialog(); break;
      case 'close-pop': closeDialog(); break;
      case 'toggle-menu': setMenu(mobileNav.hidden); break;
      case 'close-menu': setMenu(false); break;
      case 'menu-pop': setMenu(false); openDialog(); break;
    }
  });

  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (dialog && !dialog.hidden) closeDialog();
    else if (mobileNav && !mobileNav.hidden) setMenu(false);
  });

  /* ------------------------------------------------------------------
   * Stats counters (rolling digits are pure CSS; JS only toggles the state)
   * ------------------------------------------------------------------ */
  var stats = $('[data-ref="stats"]');
  if (stats) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var en = entries[0];
        if (en.isIntersecting && en.intersectionRatio > 0.35) {
          if (!stats.classList.contains('is-on')) setTimeout(function () { stats.classList.add('is-on'); }, 60);
        } else if (!en.isIntersecting) {
          stats.classList.remove('is-on');
        }
      }, { threshold: [0, 0.35, 0.6] }).observe(stats);
    } else {
      stats.classList.add('is-on');
    }
  }

  /* ------------------------------------------------------------------
   * Scene code shared with the design file (routes data + hero route map)
   * ------------------------------------------------------------------ */
  var cfg = JSON.parse($('#scene-config').textContent);
  function Scene(props) { this.props = props; }
  Scene.prototype = {
    get ROUTES() {
return {
from: [['NYC', 'Newark, NJ'], ['SAV', 'Savannah, GA'], ['HOU', 'Houston, TX'], ['LAX', 'Los Angeles, CA'], ['IND', 'Indianapolis, IN']],
to: [['ROT', 'Rotterdam'], ['BRE', 'Bremerhaven'], ['KLA', 'Klaipėda'], ['GDY', 'Gdynia']],
// [days, price] per terminal (rows) × port (columns)
p: [
[['22–27', 995], ['23–28', 1195], ['24–30', 1195], ['26–32', 1495]],
[['15–22', 995], ['17–23', 1195], ['18–24', 1195], ['20–27', 1495]],
[['24–29', 1095], ['25–31', 1295], ['26–32', 1295], ['28–34', 1595]],
[['30–44', 1545], ['32–46', 1745], ['33–47', 1745], ['35–49', 2045]],
[['22–30', 1095], ['24–32', 1295], ['25–33', 1295], ['27–35', 1595]]
]
};
},

get LAND() { return '|12:b.1.f.2|18:b.3.f.4.k.1|1e:c.1.e.1.g.7.12.1|1k:e.2.i.7|1q:e.1.g.2.j.8.x.1|1x:b.2.g.4.l.9.1b.1.1i.1|23:d.1.f.1.i.1.k.1.p.8.1e.1.1k.5.1u.2|29:s.8.1h.1.1o.5|2f:d.2.h.1.j.2.m.3.u.8.1k.1.1o.1.1r.6.1y.2.21.2|2l:e.1.g.3.l.1.n.4.w.9.1o.1.1s.1.1w.c.2b.2|2r:6.2.h.4.n.1.p.5.z.9.1k.2.1s.1.1w.h.2e.7|2x:5.7.e.2.i.5.p.1.u.2.12.8.1n.3.1y.1.20.r.2s.4|32:0.1.4.g.q.2.t.1.w.3.13.7.1n.8.1w.1.20.5.26.w|38:0.2.5.r.z.3.15.6.1r.8.20.9.2a.y|3e:0.3.4.t.10.2.13.1.17.6.1h.3.1t.8.23.1b|3k:2.1.5.1.7.s.10.5.19.5.1j.4.1w.4.21.3.25.1f|3p:3.1.7.q.10.1.14.1.1c.3.1n.1.1y.4.23.1l|3v:6.s.11.1.13.1.17.2.1e.3.20.4.26.1o|41:6.t.15.3.1h.2.24.3.29.1j.3t.5|46:5.1.7.4.c.2.g.k.17.3.1k.1.25.6.2g.1f.3y.1|4b:9.2.i.j.18.3.1d.1.28.5.2g.1f.42.2|4h:a.2.k.j.1a.7.26.2.2e.2.2i.1h.47.2|4m:9.1.m.k.1a.1.1c.7.28.2.2f.1.2h.1.2l.1i.4b.3|4r:8.1.m.o.1c.9.2a.3.2i.1.2k.1.2o.1i.4f.3|4w:6.1.n.p.1d.b.2b.2.2f.1.2k.1.2m.1p.4c.1.4k.2|51:q.n.1f.b.2e.1.2g.3.2l.1y.4p.1.4x.1|56:r.o.1g.c.2j.2.2n.20.4u.1|5b:s.10.1t.1.2l.1.2o.22.4r.1|5g:u.v.1q.1.1u.3.2p.25.4v.2|5l:v.x.1v.4.2q.28|5p:w.y.1y.1.2t.u.3p.1c.53.1|5u:x.10.2w.i.3g.1.3j.6.3s.1d|5y:x.x.1w.1.2y.8.38.8.3m.5.3t.1f.5b.1|63:y.x.2w.7.38.2.3b.7.3q.4.3x.1e.5f.3|67:z.x.2y.8.3b.2.3f.6.3t.4.41.1b.5i.1|6b:z.x.30.6.3b.1.3f.2.3i.3.3m.1.3o.d.44.1b.5m.1|6f:10.w.32.5.39.1.3d.1.3k.2.3o.f.46.16.5d.1.5g.1.5p.2|6j:11.w.34.5.3n.2.3q.f.49.15.5j.2.5t.1|6n:12.u.36.4.3l.1.3q.1.3u.f.4b.1a.5o.1.5v.2|6r:13.v.3e.7.42.1l.5r.2.5x.3|6u:15.u.3b.b.41.1.44.1k.5t.2.5x.3.61.1|6y:17.r.3c.c.46.1n.5z.1.61.1|71:18.q.3c.h.3x.2.47.1p.62.1|75:19.1.1c.m.3d.k.3z.5.46.1.49.1q|78:1a.1.1d.g.1w.3.3f.16.4m.1g|7b:1c.1.1e.c.1z.2.3a.1.3g.v.4c.b.4p.1f|7e:1c.2.1f.a.20.2.3f.z.4f.a.4s.1e|7h:1e.1.1h.9.21.2.3g.10.4i.a.4x.1b|7j:1f.1.1i.8.22.1.3g.12.4j.b.4x.1.51.2.56.13|7m:1k.7.3h.13.4m.a.4x.3.58.13.6d.1|7p:1l.6.22.3.3i.14.4o.g.5d.y.6f.1|7r:1m.6.23.1.26.2.3i.16.4q.g.5d.2.5g.b.5v.c.68.2|7t:1m.7.1y.2.28.2.3k.16.4s.e.5h.b.5x.b.6a.1|7v:1n.7.1y.3.2c.3.3l.16.4u.d.5j.9.5z.a.6b.1|7x:1p.c.29.1.2h.1.3m.17.4v.c.5k.9.61.a.6m.1|7z:1s.9.3m.19.4y.8.5m.7.63.a.6n.2|81:1y.7.3n.19.4z.7.5o.5.67.9.6p.1|83:1z.7.3o.1b.50.5.5q.4.69.9.6r.1|84:22.4.3o.1f.5r.4.6a.1.6c.7|85:24.2.2g.2.3p.1d.5s.3.6b.1.6e.5.6w.1|87:25.2.2f.5.2p.1.3r.1c.56.3.5u.3.6c.1.6g.4.6v.2|88:26.2.2e.3.2i.8.3t.1h.5v.2.6d.1.6i.2.6t.1.6x.1|89:28.2.2c.f.3u.1g.5w.1.5y.2.6e.1.6y.3|8a:2d.g.3v.1f.5z.2.6f.1.70.2|8a:2d.h.3x.9.49.11.5z.1.6g.2.6t.1.70.1.81.1|8b:2d.l.3y.2.4a.z.6d.2.6h.2.6t.3|8b:2d.m.4e.v.6e.2.6h.2.6s.3|8c:2d.n.4e.u.6f.3.6j.2.6r.5|8c:2c.o.4e.t.6g.3.6p.8.74.1|8c:2b.o.4e.s.6h.3.6p.7.74.1|8c:2b.q.32.2.4e.r.6g.1.6i.3.6q.5.6x.1.6z.2.77.3.7b.1|8c:2c.t.4e.q.6i.5.6q.5.6x.3.7c.3|8b:2b.y.4f.o.6i.3.6t.1.6x.2.72.1.79.8|8b:2a.11.4f.n.6j.2.7b.8.7n.2|8a:2a.12.4g.m.78.1.7b.8.7k.2.7p.1|8a:2b.11.4g.m.6l.5.7c.7|89:2b.11.4g.l.6p.4.6u.1.6y.1.7c.2.7h.2|88:2c.z.4f.m.6u.1.6y.1.7h.2.7r.1|87:2c.x.4f.m.7s.1|85:2c.w.4e.l.72.2.7a.1|84:2c.u.4c.n.56.1.70.4.79.1|83:2c.u.4b.n.54.2.6v.2.6y.5.78.2|81:2c.t.4a.n.52.2.6s.a.76.3.7r.1|7z:2e.q.49.m.4z.4.6p.d.74.4|7x:2e.p.48.k.4x.5.6n.j.7v.1|7v:2e.o.47.j.4w.4.6l.k|7t:2e.n.47.h.4v.3.55.1.6h.o|7r:2d.n.46.h.4t.4.6d.q|7p:2c.m.46.g.4s.3.6a.t|7m:2b.j.44.g.4q.3.67.t|7j:2a.h.43.e.4p.1.65.t|7h:2a.g.42.d.64.t|7e:29.g.40.d.61.t|7b:27.h.40.b.5z.t|78:26.g.3y.a.5x.s|75:25.f.3x.9.5v.r|71:24.e.3v.8.5s.7.65.d|6y:23.d.3u.6.5p.6.63.1.65.9|6u:22.9.2c.2.5m.2.62.8|6r:20.b.60.7|6n:1z.b.5w.7|6j:1y.a.5v.3.6g.2|6f:1w.8.6b.2|6b:1v.5.21.1.68.1|67:1u.5.5l.2.62.1|63:1s.6.5i.1.5x.2|5y:1r.5.5r.2|5u:1p.5.5m.3|5p:1n.5|5l:1n.5|5g:1m.3.3r.1|5b:1k.3|56:1j.2.1q.1|51:1i.2|4w:1g.3.1x.1|4r:1g.2||'; },

mapInit() {
const rows = this.LAND.split('|').map((r) => {
if (!r) return null;
const p = r.split(':'), a = p[1].split('.').map((x) => parseInt(x, 36)), runs = [];
for (let k = 0; k < a.length; k += 2) runs.push([a[k], a[k] + a[k + 1]]);
return { n: parseInt(p[0], 36), runs };
});
const land = (lat, lon) => {
const r = rows[Math.round((84 - lat) / 1.2)]; if (!r) return false;
const i = Math.floor(((lon + 180) / 360) * r.n);
for (const q of r.runs) if (i >= q[0] && i < q[1]) return true;
return false;
};
const us = [['NYC', 40.69, -74.15, 1, -1], ['SAV', 32.08, -81.09, 1, 1], ['HOU', 29.75, -95.36, -1, 1], ['LAX', 33.74, -118.27, 1, 1], ['IND', 39.77, -86.16, -1, -1]];
const eu = [['ROT', 51.95, 4.14, -1, 1], ['BRE', 53.54, 8.58, 1, 1], ['GDY', 54.52, 18.53, -1, -1], ['KLA', 55.71, 21.13, 1, -1]];
const pick = [[33.45, -112.07, 3], [40.79, -73.13, 0], [35.78, -78.64, 1], [32.78, -96.8, 2], [41.88, -87.63, 4], [39.1, -94.58, 2], [39.96, -83.0, 4], [36.16, -86.78, 1], [38.63, -90.2, 4], [33.75, -84.39, 1]];
this.m = { land, us, eu, pick, arcs: [], rip: [], next: 0.6, last: 0, key: '' };
},

map(now) {
const el = this.mEl; if (!el) return;
if (!this.m) this.mapInit();
const m = this.m, t = now / 1000, dt = Math.min(0.05, m.last ? t - m.last : 0); m.last = t;
const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
const pr = this.props, num = (v, d) => { const x = typeof v === 'string' ? parseFloat(v) : v; return typeof x === 'number' && isFinite(x) ? x : d; };
const dpr = Math.min(2, window.devicePixelRatio || 1), narrow = W < 900;
const zoom = num(pr.mapZoom, 0.78) * (narrow ? 1.25 : 1), shift = narrow ? 0 : num(pr.mapShift, 0.12), my = num(pr.mapY, narrow ? 0.62 : 0.4);
const sp = Math.max(4, num(pr.dotSpacing, 9) * Math.min(1, W / 1200 + 0.3));
const hE = this.hEl, sE = this.sEl;
// on narrow screens the map sits in the gap between the text and the stats row
const cyM = narrow && hE && sE ? (hE.offsetTop + hE.offsetHeight + sE.offsetTop) / 2 : H * my;
const key = [W, H, zoom, shift, cyM, sp, num(pr.textClear, 0.8), hE ? hE.offsetLeft + ':' + hE.offsetTop + ':' + hE.offsetHeight + ':' + hE.offsetWidth : 0].join(',');
// Mercator; window centred on lon -47 / lat 42, pushed right so the text column sits over the Pacific/West
const k = (W * zoom) / 162, R = (k * 180) / Math.PI, lonC = -47;
const yM = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)), yc = yM(42);
const X = (lon) => W / 2 + (lon - lonC) * k + shift * W, Y = (lat) => cyM - (yM(lat) - yc) * R;
if (key !== m.key) {
m.key = key; el.width = W * dpr; el.height = H * dpr;
let cx = W * 0.25, cy = H * 0.35, rx = W * 0.25, ry = H * 0.3;
if (hE) { cx = hE.offsetLeft + hE.offsetWidth / 2; cy = hE.offsetTop + hE.offsetHeight / 2; rx = hE.offsetWidth * 0.62; ry = hE.offsetHeight * 0.62; }
const clr = num(pr.textClear, 0.8), ss = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
m.fade = (x, y) => 1 - clr * (1 - ss(0.5, 1.15, Math.hypot((x - cx) / rx, (y - cy) / ry)));
const buckets = Array.from({ length: 8 }, () => []);
for (let y = 0; y < H + sp; y += sp) {
const lat = ((2 * Math.atan(Math.exp(yc + (cyM - y) / R)) - Math.PI / 2) * 180) / Math.PI;
if (lat < 8 || lat > 74) continue;
for (let x = (((W / 2 + shift * W) % sp) + sp) % sp; x < W; x += sp) {
const lon = lonC + (x - W / 2 - shift * W) / k;
if (lon < -170 || lon > 60 || !m.land(lat, lon)) continue;
buckets[Math.min(7, Math.floor(m.fade(x, y) * 8))].push(x, y);
}
}
m.dots = buckets; m.dotR = Math.max(0.9, sp * 0.14);
const P = (q) => ({ code: q[0], x: X(q[2]), y: Y(q[1]), lx: q[3], ly: q[4] });
m.U = m.us.map(P); m.E = m.eu.map(P);
m.T = m.pick.map((q) => ({ x: X(q[1]), y: Y(q[0]), to: m.U[q[2]] }));
m.arcs = []; m.rip = [];
}
const c = el.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
const rgb = (h, d) => { const x = String(h ?? d).replace('#', ''); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) || 0); };
const rc = rgb(pr.routeColor, '#219AF3'), dc = rgb(pr.dotColor, '#7EC5F9'), tc = rgb(pr.truckColor, '#F08A4B');
const C = (v, a) => 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
const dA = num(pr.dotOpacity, 0.42), r0 = m.dotR;
m.dots.forEach((b, i) => { if (!b.length) return; c.fillStyle = C(dc, dA * (i + 0.5) / 8); for (let j = 0; j < b.length; j += 2) c.fillRect(b[j] - r0, b[j + 1] - r0, r0 * 2, r0 * 2); });
const arcH = num(pr.arcHeight, 0.2);
const bez = (a, b, s) => { const mx = (a.x + b.x) / 2, my2 = Math.min(a.y, b.y) - arcH * Math.abs(b.x - a.x); const u = 1 - s; return [u * u * a.x + 2 * u * s * mx + s * s * b.x, u * u * a.y + 2 * u * s * my2 + s * s * b.y]; };
const lane = num(pr.laneOpacity, 0.14);
if (lane > 0) { c.lineWidth = 1; c.setLineDash([2, 5]); for (const a of m.U) for (const b of m.E) { c.strokeStyle = C(rc, lane); c.beginPath(); for (let j = 0; j <= 40; j++) { const p = bez(a, b, j / 40); if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); } c.setLineDash([]); }
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const per = Math.max(2, num(pr.truckPeriod, 7));
m.T.forEach((q, i) => {
const f = m.fade(q.x, q.y);
c.strokeStyle = C(tc, 0.3 * f); c.lineWidth = 1; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.to.x, q.to.y); c.stroke(); c.setLineDash([]);
c.fillStyle = C(tc, 0.45 * f); c.beginPath(); c.arc(q.x, q.y, 2, 0, 6.2832); c.fill();
if (reduce) return;
const ph = ((t + (i * per) / m.T.length * 1.7) % per) / per; if (ph > 0.6) return;
const e = ph / 0.6, s = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2, x = q.x + (q.to.x - q.x) * s, y = q.y + (q.to.y - q.y) * s, a = Math.min(1, Math.min(e, 1 - e) * 8) * (0.4 + 0.6 * f);
c.fillStyle = C(tc, 0.25 * a); c.beginPath(); c.arc(x, y, 6, 0, 6.2832); c.fill();
c.fillStyle = C(tc, a); c.beginPath(); c.arc(x, y, 2.6, 0, 6.2832); c.fill();
});
if (!m.arcs.length && m.next === Infinity) m.next = t + num(pr.arcPause, 1);
if (!reduce && t > m.next) {
m.next = Infinity;
const n = Math.max(1, Math.round(num(pr.arcsPerWave, 2))), stag = num(pr.arcStagger, 0.5), used = {};
for (let j = 0; j < n; j++) {
let ai = Math.floor(Math.random() * m.U.length); for (let q = 0; q < 4 && used['a' + ai]; q++) ai = Math.floor(Math.random() * m.U.length);
let bi = Math.floor(Math.random() * m.E.length); for (let q = 0; q < 4 && used['b' + bi]; q++) bi = Math.floor(Math.random() * m.E.length);
used['a' + ai] = used['b' + bi] = 1;
m.arcs.push({ a: m.U[ai], b: m.E[bi], t0: t + j * stag, dur: 2.6 / Math.max(0.2, num(pr.arcSpeed, 1)), hold: 0.6, hit: false });
}
}
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
m.arcs = m.arcs.filter((ar) => {
const age = t - ar.t0; if (age < 0) return true;
const head = ease(Math.min(1, age / ar.dur)), tail = ease(Math.max(0, Math.min(1, (age - ar.dur - ar.hold) / (ar.dur * 0.7))));
if (tail >= 1) return false;
if (!ar.hit && head >= 1) { ar.hit = true; m.rip.push({ x: ar.b.x, y: ar.b.y, r: 0, f: 1, age: 0 }); }
for (let j = 0; j <= 80; j++) {
const s = tail + ((head - tail) * j) / 80, p = bez(ar.a, ar.b, s), f = m.fade(p[0], p[1]);
const near = head < 1 ? Math.max(0, 1 - (head - s) * 6) : 0, fd = tail > 0 ? Math.min(1, (s - tail) * 8) : 1;
c.fillStyle = C(rc, (0.55 + 0.45 * near) * fd * (0.35 + 0.65 * f)); c.beginPath(); c.arc(p[0], p[1], 1.2 + near * 0.7, 0, 6.2832); c.fill();
}
if (head < 1) { const p = bez(ar.a, ar.b, head); const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], 14); g.addColorStop(0, C(rc, 0.55)); g.addColorStop(1, C(rc, 0)); c.fillStyle = g; c.fillRect(p[0] - 14, p[1] - 14, 28, 28); c.fillStyle = C(rc, 1); c.beginPath(); c.arc(p[0], p[1], 3, 0, 6.2832); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], 1.2, 0, 6.2832); c.fill(); }
return true;
});
m.rip = m.rip.filter((r) => { r.age += dt; const q = r.age / 1.2; if (q >= 1) return false; r.r = 30 * (1 - Math.pow(1 - q, 3)); r.f = 1 - q; c.strokeStyle = C(rc, 0.6 * r.f); c.lineWidth = 1.2; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 6.2832); c.stroke(); return true; });
const lab = num(pr.labelOpacity, 1);
c.font = '600 10px Inter, system-ui, sans-serif'; c.textBaseline = 'middle';
for (const set of [m.U, m.E]) for (const q of set) {
const f = m.fade(q.x, q.y);
c.fillStyle = C(rc, 0.2 * f + 0.06); c.beginPath(); c.arc(q.x, q.y, 6.5, 0, 6.2832); c.fill();
c.fillStyle = C(rc, 0.5 + 0.5 * f); c.beginPath(); c.arc(q.x, q.y, 2.8, 0, 6.2832); c.fill();
if (lab <= 0 || W < 520) continue;
const tw = c.measureText(q.code).width + 12, lx = q.lx > 0 ? q.x + 10 : q.x - 10 - tw, ly = q.y + q.ly * 12 - 8;
c.globalAlpha = lab * (0.2 + 0.8 * f);
c.fillStyle = 'rgba(11,20,36,.85)'; c.strokeStyle = 'rgba(126,197,249,.35)'; c.lineWidth = 1; c.beginPath(); if (c.roundRect) c.roundRect(lx, ly, tw, 16, 8); else c.rect(lx, ly, tw, 16); c.fill(); c.stroke();
c.fillStyle = '#CFE6FB'; c.fillText(q.code, lx + 6, ly + 8.5);
c.globalAlpha = 1;
}
}
  };
  var scene = new Scene(cfg.props);

  /* ------------------------------------------------------------------
   * Route calculator: terminal × port -> transit time and price
   * ------------------------------------------------------------------ */
  var R = scene.ROUTES;
  var sel = { from: 1, to: 0 };
  var priceBox = $('[data-price]');
  var DIGITS = '<i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i>';
  var money = function (n) { return '$' + n.toLocaleString('en-US'); };

  function setPrice(str) {
    if (!priceBox) return;
    var text = priceBox.querySelector('[data-price-text]');
    if (text) text.textContent = str;
    var parts = $$(':scope > span:not(.sr-only)', priceBox);
    var chars = str.split('');
    var same = parts.length === chars.length && chars.every(function (ch, i) { return /\d/.test(ch) === parts[i].classList.contains('rd'); });
    if (!same) {
      // rebuild the digit strip when the number of characters changes ($995 -> $1,545)
      parts.forEach(function (p) { p.remove(); });
      chars.forEach(function (ch) {
        var span = doc.createElement('span');
        if (/\d/.test(ch)) {
          span.className = 'rd';
          span.setAttribute('aria-hidden', 'true');
          span.innerHTML = '<span style="transform:translateY(0em)">' + DIGITS + '</span>';
        } else {
          span.textContent = ch;
        }
        priceBox.appendChild(span);
      });
      parts = $$(':scope > span:not(.sr-only)', priceBox);
      void priceBox.offsetWidth; // let the new strips start from 0 so they roll in
    }
    chars.forEach(function (ch, i) {
      if (/\d/.test(ch)) parts[i].firstElementChild.style.transform = 'translateY(-' + (+ch * 1.1).toFixed(2) + 'em)';
    });
  }

  function setText(key, value) { var n = $('[data-t="' + key + '"]'); if (n) n.textContent = value; }

  function renderRoute() {
    var cur = R.p[sel.from][sel.to];
    $$('[data-pick^="from:"]').forEach(function (b) { var on = +b.getAttribute('data-pick').split(':')[1] === sel.from; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('[data-pick^="to:"]').forEach(function (b) { var on = +b.getAttribute('data-pick').split(':')[1] === sel.to; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('[data-pick^="cell:"]').forEach(function (b) { var p = b.getAttribute('data-pick').split(':'); b.classList.toggle('on', +p[1] === sel.from && +p[2] === sel.to); });
    setText('rFrom', R.from[sel.from][0]); setText('rFromCity', R.from[sel.from][1]);
    setText('rTo', R.to[sel.to][0]); setText('rToCity', R.to[sel.to][1]);
    setText('rDays', cur[0]);
    var popular = $('[data-when="rPopular"]'); if (popular) popular.hidden = sel.to !== 0;
    setPrice(money(cur[1]));
  }

  function onPick(v) {
    var p = v.split(':');
    if (p[0] === 'from') sel.from = +p[1];
    else if (p[0] === 'to') sel.to = +p[1];
    else { sel.from = +p[1]; sel.to = +p[2]; }
    renderRoute();
  }

  /* ------------------------------------------------------------------
   * Hero route map (canvas). Runs only while the hero is on screen.
   * ------------------------------------------------------------------ */
  var canvas = $('[data-ref="map"]');
  scene.mEl = canvas;
  scene.hEl = $('[data-ref="hero-text"]');
  scene.sEl = stats;
  var heroVisible = false, mapReady = false, raf = 0;

  function frame(ts) {
    raf = 0;
    if (mapReady && heroVisible && !reduceMotion.matches) scene.map(ts);
    schedule();
  }
  function schedule() {
    if (raf || doc.hidden || !canvas) return;
    if (mapReady && heroVisible && !reduceMotion.matches) raf = requestAnimationFrame(frame);
  }
  if (canvas) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { heroVisible = entries[0].isIntersecting; schedule(); }).observe(canvas);
    } else heroVisible = true;
    doc.addEventListener('visibilitychange', schedule);
    // Start once the page has loaded, so the map never competes with first paint.
    var start = function () {
      var go = function () { mapReady = true; if (reduceMotion.matches) scene.map(performance.now()); schedule(); };
      if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 200);
    };
    if (doc.readyState === 'complete') start(); else window.addEventListener('load', start);
    // Reduced motion: one still frame, redrawn on resize.
    window.addEventListener('resize', function () { if (mapReady && reduceMotion.matches) requestAnimationFrame(function (ts) { scene.map(ts); }); });
  }
})();
