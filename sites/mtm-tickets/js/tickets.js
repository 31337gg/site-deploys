/* Medieval Torture Museum — ticket selection & checkout
   No dependencies. Config is read from <script id="mtm-config" type="application/json">.
   Integration: listen for the "mtm:checkout" event on document; its detail holds the order. */
(function () {
  'use strict';

  var cfgEl = document.getElementById('mtm-config');
  var CFG = cfgEl ? JSON.parse(cfgEl.textContent) : {};
  var params = new URLSearchParams(location.search);
  var cityName = params.get('city') || CFG.city;
  var P = CFG.cities[cityName] || CFG.cities[CFG.city];
  var MAX_T = CFG.maxTickets || 10;
  var MAX_B = CFG.maxBracelets || 20;
  var INS = CFG.insurance;
  var BAND = CFG.bracelet.price;
  var CODES = CFG.promoCodes || {};
  var MQ = window.matchMedia('(min-width: 640px)');
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');

  var IMGS = [
    { src: 'assets/img/bracelet-hero.webp', alt: 'Red cord protection bracelet with a pentagram charm' },
    { src: 'assets/img/b-wrist.webp', alt: 'Protection bracelet worn on a wrist' },
    { src: 'assets/img/b-close.webp', alt: 'Close-up of the steel pentagram charm' },
    { src: 'assets/img/b-stone.webp', alt: 'Protection bracelet on dark stone' }
  ];

  var state = {
    plan: 'complete', qty: 2, step: 'tickets',
    protect: true, bands: 0, bandQty: 2, hero: 0,
    promoOpen: false, code: '', applied: '', err: '',
    insInfo: false, terms: false
  };

  /* ---------- pricing ---------- */
  function money(c) { return (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(2); }
  function second() { return P.first - Math.round(P.first / 2); }
  function unitPrice(plan, i) {
    if (plan === 'museum') return P.museum;
    if (i === 1) return P.first;
    if (i === 2) return second();
    if (i === 3) return P.third;
    return P.next;
  }
  function ticketLines(plan, n) {
    if (plan === 'museum') return [{ label: 'Museum Only × ' + n, amount: P.museum * n }];
    var l = [{ label: '1st ticket', amount: P.first }];
    if (n >= 2) l.push({ label: '2nd ticket · 50% off', amount: second() });
    if (n >= 3) l.push({ label: '3rd ticket', amount: P.third });
    if (n >= 4) l.push({ label: n === 4 ? '4th ticket' : '4th–' + n + 'th tickets × ' + (n - 3), amount: P.next * (n - 3) });
    return l;
  }
  function compute() {
    var s = state, n = s.qty, bundle = s.plan === 'complete';
    var tl = ticketLines(s.plan, n);
    var sub = tl.reduce(function (a, x) { return a + x.amount; }, 0);
    var promo = s.applied ? CODES[s.applied] : null;
    var disc = promo ? (promo.pct ? Math.round(sub * promo.pct / 100) : Math.min(promo.off, sub)) : 0;
    var tickets = sub - disc;
    var regularEach = bundle ? P.first : P.museum;
    var protectAmt = s.protect ? INS * n : 0;
    var bandAmt = s.bands * BAND;
    var tax = Math.round(tickets * P.tax);
    var lines = tl.map(function (x) { return { label: x.label, amount: x.amount }; });
    if (promo) lines.push({ label: 'Promo ' + s.applied, amount: -disc, discount: true });
    if (s.protect) lines.push({ label: 'Ticket insurance × ' + n, amount: protectAmt });
    if (s.bands) lines.push({ label: 'Protection bracelet × ' + s.bands, amount: bandAmt });
    if (tax) lines.push({ label: P.taxLabel, amount: tax });
    return {
      n: n, bundle: bundle, tl: tl, sub: sub, promo: promo, disc: disc, tickets: tickets,
      regular: regularEach * n, save: regularEach * n - tickets, protectAmt: protectAmt,
      bandAmt: bandAmt, tax: tax, grand: tickets + protectAmt + bandAmt + tax, lines: lines
    };
  }

  /* ---------- odometer ---------- */
  function Odometer(el) {
    this.el = el; this.cols = []; this.value = null;
    this.vis = document.createElement('span');
    this.vis.className = 'odo'; this.vis.setAttribute('aria-hidden', 'true');
    this.sr = document.createElement('span'); this.sr.className = 'sr-only';
    el.textContent = ''; el.appendChild(this.vis); el.appendChild(this.sr);
  }
  Odometer.prototype.set = function (str) {
    str = String(str);
    if (str === this.value) return;
    var animate = this.value !== null && !REDUCED.matches;
    this.value = str; this.sr.textContent = str;
    var chars = str.split('').reverse();
    var self = this;
    chars.forEach(function (ch, i) {
      var isNum = ch >= '0' && ch <= '9';
      var c = self.cols[i];
      if (!c || c.isNum !== isNum) {
        var node;
        if (isNum) {
          node = document.createElement('span'); node.className = 'odo__col';
          var strip = document.createElement('span'); strip.className = 'odo__strip';
          for (var d = 9; d >= 0; d--) { var x = document.createElement('span'); x.textContent = d; strip.appendChild(x); }
          node.appendChild(strip);
        } else { node = document.createElement('span'); }
        if (c) self.vis.replaceChild(node, c.node); else self.vis.appendChild(node);
        c = self.cols[i] = { isNum: isNum, node: node, strip: isNum ? node.firstChild : null, fresh: true };
      }
      if (isNum) {
        var y = 'translateY(-' + (9 - +ch) * 10 + '%)';
        if (!animate || c.fresh) { c.strip.style.transition = 'none'; c.strip.style.transform = y; c.strip.offsetHeight; c.strip.style.transition = ''; }
        else { c.strip.style.transitionDelay = (i * 0.03).toFixed(2) + 's'; c.strip.style.transform = y; }
        c.fresh = false;
      } else { c.node.textContent = ch; }
    });
    while (this.cols.length > chars.length) { var gone = this.cols.pop(); gone.node.remove(); }
  };

  /* ---------- DOM ---------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var page = $('#mtm-page');
  var flow = $('#flow');
  var dialog = $('.flow__dialog', flow);
  var promoInput = $('#promo-code');
  var odos = $$('[data-odo]').map(function (el) { return { key: el.getAttribute('data-odo'), odo: new Odometer(el) }; });

  $$('button:not(.video-poster), .plan').forEach(function (b) { b.classList.add('ripple-host'); });
  $$('[data-link]').forEach(function (a) { var u = CFG.links && CFG.links[a.getAttribute('data-link')]; if (u) a.href = u; });

  function setText(key, val) { $$('[data-bind="' + key + '"]').forEach(function (el) { if (el.textContent !== String(val)) el.textContent = val; }); }
  function setShow(key, on) { $$('[data-show="' + key + '"]').forEach(function (el) { el.hidden = !on; }); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function renderLines(key, lines) {
    var html = lines.map(function (l) {
      return '<div class="line"><span>' + esc(l.label) + '</span><span class="line__amount' + (l.discount ? ' line__amount--discount' : '') + '">' + money(l.amount) + '</span></div>';
    }).join('');
    $$('[data-list="' + key + '"]').forEach(function (el) { if (el.innerHTML !== html) el.innerHTML = html; });
  }

  var friendEl = $('#friend');

  function render() {
    var s = state, v = compute(), n = v.n;

    // plan cards
    $$('.plan').forEach(function (card) {
      var on = card.getAttribute('data-plan') === s.plan;
      card.classList.toggle('is-selected', on);
      $('input', card).checked = on;
    });
    setText('museumPrice', money(P.museum));
    setText('firstPrice', money(P.first));
    setText('pairEach', money(Math.round((P.first + second()) / 2)));

    // friend banner
    var friend = !v.bundle
      ? { show: true, text: '50% OFF your 2nd ticket comes with Complete Experience.', btn: 'Switch', act: 'switch' }
      : n === 1 ? { show: true, text: 'Get 50% OFF your 2nd ticket.', btn: '+ ' + money(second()), act: 'add' } : { show: false };
    if (friend.show) {
      setText('friendText', friend.text); setText('friendBtn', friend.btn);
      $('[data-action="friend"]').setAttribute('data-friend', friend.act);
    }
    friendEl.classList.toggle('is-open', friend.show);
    friendEl.setAttribute('aria-hidden', friend.show ? 'false' : 'true');
    if ('inert' in friendEl) friendEl.inert = !friend.show;

    // steppers
    $$('[data-action="dec"]').forEach(function (b) { b.disabled = n <= 1; });
    $$('[data-action="inc"]').forEach(function (b) { if (!b.classList.contains('nudge')) b.disabled = n >= MAX_T; });
    $$('[data-action="bandDec"]').forEach(function (b) { b.disabled = s.bandQty <= 1; });
    $$('[data-action="bandInc"]').forEach(function (b) { b.disabled = s.bandQty >= MAX_B; });

    // page totals
    setText('pageStrike', money(v.regular));
    setText('pageSave', money(v.regular - v.sub));
    setShow('hasPageStrike', v.regular > v.sub);
    setShow('hasNudge', v.bundle && n >= 2 && n < MAX_T);
    setText('nudgeTitle', n === 2 ? 'Add one more for a friend' : 'Add another ticket');
    setText('nudgeSub', n === 2 ? '3rd ticket price' : 'Every next ticket price');
    setText('nextPrice', money(unitPrice(s.plan, n + 1)));

    // bracelet
    setText('bandPrice', money(BAND));
    setText('bandWas', CFG.bracelet.was ? money(CFG.bracelet.was) : '');
    setText('bandQty', s.bandQty);
    setText('bandWord', s.bandQty === 1 ? 'bracelet' : 'bracelets');
    setText('bandCost', money(BAND * s.bandQty));
    var hero = $('#band-hero');
    if (hero.getAttribute('src') !== IMGS[s.hero].src) { hero.src = IMGS[s.hero].src; hero.alt = IMGS[s.hero].alt; }
    $$('.thumb').forEach(function (t) { t.setAttribute('aria-pressed', String(+t.getAttribute('data-thumb') === s.hero)); });
    setText('qty', n);
    setText('planName', v.bundle ? 'Complete Experience' : 'Museum Only');

    // payment
    $('#insurance').classList.toggle('is-on', s.protect);
    $('#insurance-input').checked = s.protect;
    setText('protectCost', money(INS * n));
    setText('protectEach', money(INS));
    var info = $('[data-action="insInfo"]');
    info.setAttribute('aria-expanded', String(s.insInfo));
    $('#insurance-info').hidden = !s.insInfo;
    setShow('showPromoLink', !v.promo && !s.promoOpen);
    setShow('showPromoField', !v.promo && s.promoOpen);
    setShow('hasApplied', !!v.promo);
    setText('appliedCode', s.applied);
    setText('appliedLabel', v.promo ? v.promo.label : '');
    setText('err', s.err);
    promoInput.setAttribute('aria-invalid', s.err ? 'true' : 'false');
    renderLines('lines', v.lines);
    setText('grand', money(v.grand));
    setText('save', money(v.save));
    setShow('hasSave', v.save > 0);
    $('#terms').classList.toggle('is-on', s.terms);
    $('#terms-input').checked = s.terms;
    $$('[data-pay]').forEach(function (b) { b.disabled = !s.terms; });

    // rolling numbers
    var nums = { qty: String(n), bandQty: String(s.bandQty), pageTotal: money(v.sub), grand: money(v.grand) };
    odos.forEach(function (o) { o.odo.set(nums[o.key]); });
  }

  function set(patch) { for (var k in patch) state[k] = patch[k]; render(); }

  /* ---------- flow (bracelet → payment) ---------- */
  var lastFocus = null, closeTimer = null;
  function modeFor(step) { return MQ.matches ? (step === 'payment' ? 'panel' : 'pop') : 'sheet'; }
  function play(el, cls) {
    el.classList.remove('is-in', 'is-out'); void el.offsetWidth; el.classList.add(cls);
  }
  function showStep(step, animate) {
    $$('.step', flow).forEach(function (el) { el.hidden = el.getAttribute('data-step') !== step; });
    dialog.setAttribute('aria-labelledby', 'flow-title-' + step);
    var mode = modeFor(step), changed = flow.getAttribute('data-mode') !== mode;
    flow.setAttribute('data-mode', mode);
    if (animate && changed) { flow.classList.add('no-fade'); play(flow, 'is-in'); requestAnimationFrame(function () { flow.classList.remove('no-fade'); }); }
    dialog.scrollTop = 0;
  }
  function openFlow() {
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    state.bandQty = state.bands || state.qty;
    set({ step: 'bracelet' });
    flow.hidden = false;
    showStep('bracelet', false);
    play(flow, 'is-in');
    document.documentElement.classList.add('is-locked');
    if ('inert' in page) page.inert = true; else page.setAttribute('aria-hidden', 'true');
    dialog.focus({ preventScroll: true });
  }
  function closeFlow() {
    if (flow.hidden || flow.classList.contains('is-out')) return;
    play(flow, 'is-out');
    closeTimer = setTimeout(function () {
      flow.hidden = true; flow.classList.remove('is-out');
      document.documentElement.classList.remove('is-locked');
      if ('inert' in page) page.inert = false; else page.removeAttribute('aria-hidden');
      state.step = 'tickets';
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }, REDUCED.matches ? 0 : 270);
  }
  var ghost = $('#ghost'), ghostDialog = $('.flow__dialog', ghost), ghostFrom = null, ghostTimer = null;
  function openGhost() {
    clearTimeout(ghostTimer);
    ghostFrom = document.activeElement;
    ghost.hidden = false;
    ghost.setAttribute('data-mode', MQ.matches ? 'pop' : 'sheet');
    play(ghost, 'is-in');
    document.documentElement.classList.add('is-locked');
    if ('inert' in page) page.inert = true; else page.setAttribute('aria-hidden', 'true');
    ghostDialog.focus({ preventScroll: true });
  }
  function closeGhost() {
    if (ghost.hidden || ghost.classList.contains('is-out')) return;
    play(ghost, 'is-out');
    ghostTimer = setTimeout(function () {
      ghost.hidden = true; ghost.classList.remove('is-out');
      document.documentElement.classList.remove('is-locked');
      if ('inert' in page) page.inert = false; else page.removeAttribute('aria-hidden');
      if (ghostFrom && ghostFrom.focus) ghostFrom.focus({ preventScroll: true });
    }, REDUCED.matches ? 0 : 270);
  }
  ghost.addEventListener('click', function (e) { if (e.target === ghost) closeGhost(); });

  /* full-screen video (Ghost Hunting) */
  var lightbox = $('#video-lightbox'), video = $('#ghost-video'), videoFrom = null;
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function openVideo() {
    videoFrom = document.activeElement;
    lightbox.hidden = false;
    if ('inert' in ghost) ghost.inert = true;
    var p = video.play(); if (p && p.catch) p.catch(function () {});
    var rf = lightbox.requestFullscreen || lightbox.webkitRequestFullscreen;
    if (rf && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
      try { var r = rf.call(lightbox); if (r && r.catch) r.catch(function () {}); } catch (err) {}
    } else if (video.webkitEnterFullscreen) {
      try { video.webkitEnterFullscreen(); } catch (err) {}
    }
    $('.lightbox__close').focus({ preventScroll: true });
  }
  function closeVideo() {
    if (lightbox.hidden) return;
    video.pause();
    if (fsElement()) { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { try { var r = ex.call(document); if (r && r.catch) r.catch(function () {}); } catch (err) {} } }
    lightbox.hidden = true;
    if ('inert' in ghost) ghost.inert = false;
    setTimeout(function () { if (videoFrom && videoFrom.focus) videoFrom.focus({ preventScroll: true }); }, 0);
  }
  function onFsChange() { if (!fsElement() && !lightbox.hidden) closeVideo(); }
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  video.addEventListener('webkitendfullscreen', closeVideo);

  function goPayment(bands) { set({ bands: bands, step: 'payment' }); showStep('payment', true); }

  MQ.addEventListener && MQ.addEventListener('change', function () {
    if (!flow.hidden) flow.setAttribute('data-mode', modeFor(state.step));
    if (!ghost.hidden) ghost.setAttribute('data-mode', MQ.matches ? 'pop' : 'sheet');
  });

  document.addEventListener('keydown', function (e) {
    var open = !lightbox.hidden ? { box: lightbox, close: closeVideo } : !ghost.hidden ? { box: ghostDialog, close: closeGhost } : !flow.hidden ? { box: dialog, close: closeFlow } : null;
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); open.close(); return; }
    if (e.key !== 'Tab') return;
    var f = $$('a[href], button:not([disabled]), input:not([disabled]), video, [tabindex]:not([tabindex="-1"])', open.box)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === open.box)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  flow.addEventListener('click', function (e) { if (e.target === flow) closeFlow(); });

  /* ---------- actions ---------- */
  function applyCode() {
    var c = (promoInput.value || '').trim().toUpperCase();
    if (!c) { set({ err: 'Enter a promo code' }); return; }
    if (!CODES[c]) { set({ err: 'This code isn’t valid' }); return; }
    promoInput.value = '';
    set({ applied: c, err: '' });
  }
  var actions = {
    dec: function () { set({ qty: Math.max(1, state.qty - 1) }); },
    inc: function () { set({ qty: Math.min(MAX_T, state.qty + 1) }); },
    friend: function (b) { if (b.getAttribute('data-friend') === 'switch') set({ plan: 'complete' }); else set({ qty: 2 }); },
    buy: openFlow,
    close: closeFlow,
    back: function () { if (state.step === 'payment') { set({ step: 'bracelet', bandQty: state.bands || state.qty }); showStep('bracelet', true); } else closeFlow(); },
    bandDec: function () { set({ bandQty: Math.max(1, state.bandQty - 1) }); },
    bandInc: function () { set({ bandQty: Math.min(MAX_B, state.bandQty + 1) }); },
    bandYes: function () { goPayment(state.bandQty); },
    bandNo: function () { goPayment(0); },
    insInfo: function () { set({ insInfo: !state.insInfo }); },
    openPromo: function () { set({ promoOpen: true }); promoInput.focus(); },
    applyCode: applyCode,
    removeCode: function () { set({ applied: '', err: '' }); },
    ghost: function () { openGhost(); },
    closeGhost: function () { closeGhost(); },
    playVideo: function () { openVideo(); },
    closeVideo: function () { closeVideo(); }
  };

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action],[data-thumb],[data-pay]');
    if (!t || t.disabled) return;
    if (t.tagName === 'A') e.preventDefault();
    if (t.hasAttribute('data-thumb')) { set({ hero: +t.getAttribute('data-thumb') }); return; }
    if (t.hasAttribute('data-pay')) { checkout(t.getAttribute('data-pay')); return; }
    var fn = actions[t.getAttribute('data-action')];
    if (fn) fn(t);
  });
  $$('.plan__input').forEach(function (r) { r.addEventListener('change', function () { if (r.checked) set({ plan: r.value }); }); });
  $('#insurance-input').addEventListener('change', function (e) { set({ protect: e.target.checked }); });
  $('#terms-input').addEventListener('change', function (e) { set({ terms: e.target.checked }); });
  promoInput.addEventListener('input', function () { if (state.err) set({ err: '' }); });
  promoInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } });

  /* card field formatting (placeholder fields until the payment SDK is attached) */
  $$('[data-format]').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, ''), f = inp.getAttribute('data-format');
      if (f === 'card') inp.value = d.slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
      else if (f === 'exp') inp.value = d.slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2');
      else inp.value = d.slice(0, 4);
    });
  });

  /* ---------- checkout hook ---------- */
  function order() {
    var v = compute();
    return {
      city: cityName, plan: state.plan, tickets: state.qty, insurance: state.protect, bracelets: state.bands,
      promoCode: state.applied || null, termsAccepted: state.terms,
      lines: v.lines.map(function (l) { return { label: l.label, amount: l.amount }; }),
      totals: { tickets: v.tickets, insurance: v.protectAmt, bracelets: v.bandAmt, tax: v.tax, total: v.grand, savings: v.save },
      currency: 'USD'
    };
  }
  function checkout(method) {
    if (!state.terms) return;
    document.dispatchEvent(new CustomEvent('mtm:checkout', { detail: { method: method, order: order() } }));
  }
  window.MTMTickets = { getOrder: order, close: closeFlow };

  /* ---------- ripple ---------- */
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.ripple-host');
    if (!b || b.disabled) return;
    var r = b.getBoundingClientRect();
    var x = e.clientX - r.left, y = e.clientY - r.top;
    var d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    b.style.setProperty('--wx', x + 'px'); b.style.setProperty('--wy', y + 'px'); b.style.setProperty('--wd', d + 'px');
    b.setAttribute('data-wave', b.getAttribute('data-wave') === 'a' ? 'b' : 'a');
  });

  /* preload bracelet photos so thumbnails swap instantly */
  window.addEventListener('load', function () { IMGS.forEach(function (i) { var im = new Image(); im.src = i.src; }); });

  render();
})();
