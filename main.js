/* Ties the page together: scroll position and the rhythm model decide what the bone looks like. */
(() => {
const $ = s => document.querySelector(s), SVG = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('#stage'), beadsCv = $('#beads'), bx = beadsCv.getContext('2d'), rhythm = new Rhythm();
let bone = null; try { if (location.search === '?still') throw Error('still version requested'); bone = new Bone($('#bone')); } catch (e) { stage.classList.add('flat'); console.warn('Showing a still picture of the bone:', e.message); }
document.documentElement.classList.toggle('live', !!bone);   // the wide poses need the 3D bone; without it the still pictures stay

/* ---------- what the bone shows in each section ---------- */
const AWAY = 8;
const scenes = [
  ['hook', () => ({ thick: .42, shift: W < 820 ? .3 : 0, B: .3, C: .3 })],
  ['treats', p => ({ thick: .46 + .66 * p, shift: W < 820 ? .3 : 0, B: .38, C: .34 + .66 * p, tags: 1 })],
  ['what', () => ({ thick: .8, shift: AWAY, B: 0, C: 0 })],
  ['rhythm', () => ({ thick: rhythm.thick, shift: W < 820 ? .22 : 0, B: rhythm.B, C: rhythm.C, tags: 1 })],
  ['why', () => ({ thick: .7, shift: AWAY, B: 0, C: 0 })],
  ['taken', () => ({ thick: .7, shift: AWAY, B: 0, C: 0 })],
  ['build', () => ({ thick: .45, shift: AWAY, B: 0, C: 0 })],
  ['story', () => ({ thick: .5, shift: AWAY, B: 0, C: 0 })],
  ['close', () => ({ thick: .42, shift: 0, B: .9, C: .3 })]
].map(([id, f]) => ({ el: $('#' + id), id, f }));
let W = 0, H = 0, tops = [], here = 'hook', thinning = 0; const WHY = 4, STORY = 7;

function measure() {
  W = document.documentElement.clientWidth; H = stage.clientHeight;
  const y = scrollY; scenes.forEach((s, i) => { const r = s.el.getBoundingClientRect(); tops[i] = [r.top + y, r.height]; });
  const d = Math.min(devicePixelRatio || 1, W < 820 ? 2 : 1.25); beadsIdle = false; beadsCv.width = W * d; beadsCv.height = H * d; bx.setTransform(d, 0, 0, d, 0, 0);
  if (bone) { bone.layout(W, H, W < 820 ? Math.min(H, $('#probe').clientHeight) : H); }
  if (bone && W >= 820 && !bone.best) bone.tune(1);
  if (bone) fitBands();
  seedBeads(); window.dose?.draw(W); drawChain(); sizeTrace(); last.key = '';
}
function look() {
  const y = scrollY, vh = W < 820 ? H : innerHeight; let i = 0; /* H does not change when a phone's bars hide */
  while (i < scenes.length - 1 && tops[i + 1][0] < y + vh * .5) i++;
  const val = k => { const [t, h] = tops[k]; return scenes[k].f(k === 1 && W < 820 ? sm(.8, 6, thinning) : clamp((y - t) / Math.max(1, h - vh), 0, 1)); };
  let v = val(i);
  const mix = (a, b, t) => ({ thick: a.thick + (b.thick - a.thick) * t, shift: a.shift + (b.shift - a.shift) * t, B: a.B + (b.B - a.B) * t, C: a.C + (b.C - a.C) * t, tags: t < .06 ? a.tags : t > .94 ? b.tags : 0 });
  const into = (y + vh - tops[i][0]) / vh, out = i < scenes.length - 1 ? (y + vh - tops[i + 1][0]) / vh : 0;
  const go = (k, t) => k === WHY ? sm(.06, .7, t) : k === STORY + 1 ? sm(.36, .95, t) : sm(.12, .92, t);   // leave room for the wide poses
  if (i > 0 && into < .95) v = mix(val(i - 1), v, go(i, into));
  else if (out > .05) v = mix(v, val(i + 1), go(i + 1, out));
  here = scenes[i].id; return bone && widePose(y, vh) || v;
}

/* ---------- two wide poses of the same bone: split by a handle, and a strand to travel along ---------- */
const slider = $('#compare'), grip = $('.compare i'), pin = $('#story .pin'), track = $('#story .years'), axis = $('#story .axis'), dates = [...track.children];
let slots = {}, split = 1, swept = calm, sweep = 0, travel = 0, pitch = 1, gone = -1;
const slotOf = (el, frame, unit = bone.unit) => { const r = el.getBoundingClientRect(), f = frame.getBoundingClientRect(); return { y: r.top - f.top + r.height / 2, half: r.height / 2 / unit - .12 }; };
function fitBands() {
  pitch = STOP * bone.unit * SMALL; const edge = parseFloat(getComputedStyle($('#why')).paddingLeft);
  travel = W < 820 ? 0 : Math.max(0, 3 * pitch - W * .5 + edge);
  const st = $('#story').style; st.setProperty('--pitch', pitch + 'px'); st.setProperty('--travel', travel + 'px');
  scenes.forEach((s, i) => { const r = s.el.getBoundingClientRect(); tops[i] = [r.top + scrollY, r.height]; });
  slots = { why: slotOf($('.compare'), scenes[WHY].el), story: slotOf($('.strand'), W < 820 ? scenes[STORY].el : pin, bone.unit * SMALL), edge, column: dates[0].offsetWidth };
  gone = -1; if (W < 820) [axis, track, ...dates].forEach(el => { el.style.transform = el.style.opacity = ''; });
  track.tabIndex = W < 820 ? 0 : -1;   // on phones the dates are a row to swipe, or to move with the arrow keys
}
function placeDates(y) { /* the dates travel with the strand; written only when they move, also while the bone is still hidden */
  const to = clamp((y - tops[STORY][0]) / Math.max(1, travel), 0, 1) * travel; if (to === gone) return; gone = to; showWay(to / Math.max(1, travel));
  axis.style.transform = track.style.transform = `translate3d(${-gone}px,0,0)`;
  dates.forEach((li, k) => { const x = slots.edge + k * pitch - gone; li.style.opacity = Math.min(sm(-30, 20, x), sm(-20, 50, W - x - slots.column)).toFixed(2); });   // a date that would be cut by the screen's edge steps back
}
/* the slider under the dates: shows how far along you are, and takes you there. Moving it scrolls the page, or on phones the row of dates */
const way = $('#travel'), knob = $('.travel i'); let wayAt = -1;
function showWay(k) {
  if (Math.abs(k - wayAt) < .0005) return; wayAt = k; knob.style.left = k * 100 + '%'; knob.parentNode.style.setProperty('--at', k);
  if (document.activeElement !== way || Math.abs(way.value / 100 - k) > .01) way.value = k * 100;
  way.setAttribute('aria-valuetext', dates[Math.round(k * 3)].querySelector('strong').textContent);
}
way.addEventListener('input', () => {
  const k = way.value / 100;
  if (W < 820) { track.style.scrollSnapType = 'none'; track.scrollLeft = k * (track.scrollWidth - track.clientWidth); }
  else scrollTo({ top: tops[STORY][0] + k * travel, behavior: 'instant' });
});
way.addEventListener('change', () => { /* phones: settle on the nearest date */
  if (W >= 820) return; const all = track.scrollWidth - track.clientWidth, stops = dates.map(d => Math.min(all, d.offsetLeft - dates[0].offsetLeft));
  const to = stops.reduce((a, b) => Math.abs(b - track.scrollLeft) < Math.abs(a - track.scrollLeft) ? b : a);
  track.scrollTo({ left: to, behavior: calm ? 'instant' : 'smooth' }); setTimeout(() => { track.style.scrollSnapType = ''; }, 500);
});
function widePose(y, vh) {
  if (W >= 820) placeDates(y); else if (y > tops[STORY][0] - vh) showWay(track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth));
  const e = k => (y + vh - tops[k][0]) / vh, reach = W / 2 / bone.unit;
  const pose = (n, open, slot, more) => ({ thick: .42, shift: 0, B: 0, C: 0, band: { pose: n, open, half: slot.half, gone: 1.7 * (1 - open), y: slot.y, reach, split: 0, thin: .93, pan: 0, ...more } });
  let open = sm(.8, .99, e(WHY)) * (1 - sm(1.02, 1.2, e(WHY)));
  if (open > .01) { const x = 22 + split * (W - 44); return pose(1, open, slots.why, { split: (x - W / 2) / bone.unit }); }
  const unit = bone.unit * SMALL;
  open = sm(.76, .99, e(STORY)) * (1 - sm(.03, .32, e(STORY + 1)));
  if (open < .01) return null;
  if (W < 820) return pose(2, open, slots.story, { pan: track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth) * (3 * STOP + .9) + .5, reach: W / 2 / unit });
  return pose(2, open, slots.story, { pan: (W / 2 - slots.edge + gone) / unit, reach: W / 2 / unit });
}
function placeGrip(dt, open) {
  if (!swept && open > .95) { sweep = Math.min(1, sweep + dt / 1.6); split = 1 - .5 * sm(0, 1, sweep); if (sweep === 1) swept = true; slider.value = split * 100; }   // once: the handle crosses to the middle and shows what it does
  grip.style.transform = `translate3d(${22 + split * (W - 44)}px,0,0)`; grip.parentNode.style.opacity = sm(.5, 1, open);
  slider.setAttribute('aria-valuetext', `${Math.round(split * 100)}% daily pulse, ${100 - Math.round(split * 100)}% constant signal`);
}
if (swept) split = .5;
slider.addEventListener('input', () => { swept = true; split = slider.value / 100; });

/* ---------- hormone beads ---------- */
let beads = [];
function seedBeads() {
  let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  beads = Array.from({ length: W < 820 ? 70 : 130 }, () => ({ x: rnd() * W, y: rnd() * H, r: 2.4 + rnd() * 3, vx: rnd() - .5, vy: rnd() - .5, q: rnd(), a: 0, seen: false }));
}
let beadFrame = 0, beadsIdle = false;
function drawBeads(dt, amount) {
  const idle = amount < .02 && beads.every(b => b.a < .02); if (idle && beadsIdle) return; bx.clearRect(0, 0, W, H); beadsIdle = idle; if (idle) return;
  beadFrame++; bx.fillStyle = '#d9f43c';
  const tall = W < 820, band = bone && bone.view.band?.pose === 1 && bone.view.band;
  beads.forEach((b, i) => {
    if (!calm) { b.x += (b.vx * 26 + 7) * dt; b.y += b.vy * 22 * dt; }
    if (b.x > W + 8) b.x = -8; if (b.x < -9) b.x = W; if (b.y > H + 8) b.y = -8; if (b.y < -9) b.y = H;
    if ((i + beadFrame) % 14 === 0 || !b.tested) {
      b.tested = true; const inside = band ? Math.abs(b.y - band.y) < slots.why.half * bone.unit * .9 : tall ? b.y < H * .4 : b.x > W * .4;
      b.seen = inside && !(bone && bone.view.shift < 1 && bone.hit(b.x, b.y));
    }
    const to = b.seen && b.q < (band ? b.x < 22 + split * (W - 44) ? amount * .5 : .8 * band.open : amount) ? 1 : 0; b.a += (to - b.a) * Math.min(1, dt * 7);
    if (b.a < .03) return; bx.globalAlpha = b.a; bx.beginPath(); bx.arc(b.x, b.y, b.r, 0, 7); bx.fill();
  });
  bx.globalAlpha = 1;
}

/* ---------- labels that follow the cells ---------- */
const lines = $('#lines'), tagEls = { builders: $('.tag.builders'), clearers: $('.tag.clearers') }, lineEls = {};
for (const k in tagEls) { lineEls[k] = document.createElementNS(SVG, 'line'); lines.append(lineEls[k]); }
function placeTags(on) {
  for (const k in tagEls) {
    const el = tagEls[k], a = bone && bone.anchor && bone.anchor[k], show = on && a && a[0] > 0 && a[0] < W;
    el.style.opacity = lineEls[k].style.opacity = show ? 1 : 0; if (!show) continue;
    const w = el.offsetWidth, h = el.offsetHeight, tall = W < 820;
    const x = clamp(a[0] + (k === 'builders' ? (tall ? -w - 26 : -w - 60) : (tall ? 34 : 80)), tall ? 10 : W * .42, W - w - 12);
    const y = clamp(a[1] + (k === 'builders' ? (tall ? -h - 24 : -h - 50) : (tall ? -h - 26 : 34)), 10, H - h - 10);
    el.style.transform = `translate(${x}px,${y}px)`;
    const l = lineEls[k]; l.setAttribute('x1', clamp(a[0], x, x + w)); l.setAttribute('y1', clamp(a[1], y, y + h)); l.setAttribute('x2', a[0]); l.setAttribute('y2', a[1]);
  }
}

/* ---------- rhythm controls ---------- */
const btn = $('#press'), bp = $('#autopulse'), bc = $('#autoconst'), dial = $('#dial'), result = $('#result'), dayEl = $('#day'), RING = 2 * Math.PI * 82;
const manual = () => { rhythm.auto = null; };
const down = () => { if (rhythm.held) return; manual(); rhythm.press(); btn.classList.add('down'); };
const up = () => { rhythm.release(); btn.classList.remove('down'); };
btn.addEventListener('pointerdown', e => { if (e.button) return; try { btn.setPointerCapture(e.pointerId); } catch {} down(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) btn.addEventListener(t, up);
btn.addEventListener('contextmenu', e => e.preventDefault());
btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(); } });
btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });
btn.addEventListener('click', e => { if (e.detail === 0 && !rhythm.held && rhythm.sinceTap > .05) { down(); setTimeout(up, 60); } });
bp.onclick = () => rhythm.play('pulse'); bc.onclick = () => rhythm.play('constant'); $('#again').onclick = () => rhythm.reset();
document.addEventListener('visibilitychange', () => { if (document.hidden) up(); });

const trace = $('#trace'), tx = trace.getContext('2d'); let TW = 0, TH = 0;
function sizeTrace() { const d = Math.min(devicePixelRatio || 1, 2); TW = trace.clientWidth; TH = trace.clientHeight; trace.width = TW * d; trace.height = TH * d; tx.setTransform(d, 0, 0, d, 0, 0); }
let traced = '';
function drawTrace() {
  const now = [rhythm.t, rhythm.trace.length, TW].join(); if (now === traced) return; traced = now;
  const days = TW < 420 ? 6 : TW < 760 ? 9 : 12, start = Math.max(0, rhythm.t - DAY * (days - .5)), X = t => (t - start) / (DAY * days) * (TW - 16) + 4, base = TH - 28, top = 10;
  tx.clearRect(0, 0, TW, TH); tx.strokeStyle = '#8d4a42'; tx.lineWidth = 2; tx.beginPath(); tx.moveTo(0, base); tx.lineTo(TW, base); tx.stroke();
  tx.fillStyle = '#e9cbb7'; tx.font = '400 14px Inter, sans-serif';
  for (let d = Math.floor(start / DAY); d < start / DAY + days; d++) { const x = X(d * DAY); if (x < -4 || x > TW - 24) continue; tx.fillText(d ? d + 1 : 'Day 1', x, TH - 6); tx.fillRect(x - 1, base, 2, 6); }
  const pts = rhythm.trace.filter(p => p[0] >= start), Y = v => base - v * (base - top);
  tx.strokeStyle = '#d9f43c'; tx.lineWidth = 3.5; tx.lineJoin = 'round'; tx.beginPath();
  pts.forEach((p, i) => { if (i && p[1] - pts[i - 1][1] > .3) tx.lineTo(X(p[0]), Y(pts[i - 1][1])); tx[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])); }); tx.stroke();
  const end = pts[pts.length - 1] || [0, 0]; tx.fillStyle = '#fbeedd'; tx.beginPath(); tx.arc(X(end[0]), Y(end[1]), 6, 0, 7); tx.fill();
}
let shown = '';
function drawControls() {
  const h = rhythm.running ? rhythm.hour : 0; dial.setAttribute('stroke-dasharray', `${RING * h} ${RING}`);
  const key = rhythm.mode + rhythm.day + rhythm.auto; if (key === shown) return; shown = key;
  if (result.textContent !== MESSAGES[rhythm.mode]) result.textContent = MESSAGES[rhythm.mode];
  dayEl.textContent = 'Day ' + rhythm.day; bp.setAttribute('aria-pressed', rhythm.auto === 'pulse'); bc.setAttribute('aria-pressed', rhythm.auto === 'constant');
}

/* ---------- the 84-bead chain ---------- */
const chain = $('#beadchain'), cut = $('#cut'), say = $('#cutsay'); let done = false, beadEls = [];
function drawChain() {
  const per = W < 820 ? 17 : 28, gap = 40, rows = Math.ceil(84 / per); chain.setAttribute('viewBox', `0 0 ${per * gap} ${rows * 54}`);
  const at = i => { const r = Math.floor(i / per), c = i % per; return [((r % 2 ? per - 1 - c : c) + .5) * gap, 27 + r * 54 + Math.sin(i * .9) * 9, Math.cos(i * .9)]; };
  const n = +cut.value, seg = (a, b) => { let d = ''; for (let i = a; i < b; i++) { const [x, y] = at(i); d += (i > a ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };
  if (!beadEls.length || beadEls.per !== per) { /* a loose coil: far beads are smaller, dimmer and drawn first. Built once, then only restyled */
    chain.innerHTML = '<defs>' + ['bone', 'signal', 'rest'].map(a => [0, 1, 2].map(l => `<image id="b-${a}-${l}" href="img/bead-${a}-${l}.webp" x="-64" y="-64" width="128" height="128"/>`).join('')).join('') + '</defs><path class="cord"/><path class="cord"/>';
    beadEls = Array.from({ length: 84 }, (_, i) => ({ i, at: at(i), el: document.createElementNS(SVG, 'use') })); beadEls.per = per;
    [...beadEls].sort((a, b) => a.at[2] - b.at[2]).forEach(b => chain.append(b.el));
  }
  const [rest, piece] = chain.querySelectorAll('.cord'), cord = (el, d, c) => { el.setAttribute('d', d); el.setAttribute('stroke', c); };
  cord(rest, seg(n, 84), '#4a1719'); cord(piece, seg(0, n), done ? '#71830f' : '#8f5a48');
  for (const { i, at: [x, y, z], el } of beadEls) {
    const on = i < n, size = on ? (done ? 20.5 : 19.5) : done ? 15 : 16, l = z > .1 ? 0 : z > -.65 ? 1 : 2;
    el.setAttribute('href', `#b-${on ? done ? 'signal' : 'bone' : 'rest'}-${l}`); el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size * (1 + .12 * z) / 64).toFixed(3)})`);
  }
}
function onCut() {
  const n = +cut.value; done = n === 34; drawChain();
  say.textContent = done ? 'That is teriparatide: the first 34 beads. This piece alone carries the message.' : `Cutting after bead ${n}. ${n > 34 ? 'Go shorter.' : 'Go longer.'}`;
}
/* markings: the handle is 36px wide, so its centre travels between the 18px insets set in the CSS */
const mark = (n, cls, label) => `<i class="${cls}" style="left:${(n - 1) / 82 * 100}%">${label ? `<b>${n}</b>` : ''}</i>`;
$('.scale').innerHTML = Array.from({ length: 16 }, (_, k) => (k + 1) * 5).map(n => mark(n, n % 10 ? '' : 'ten', n % 10 === 0)).join('');
$('.goal').innerHTML = mark(34, '', true);
cut.addEventListener('input', () => { if (Math.abs(+cut.value - 34) <= 1 && cut.dataset.drag) cut.value = 34; onCut(); });
cut.addEventListener('pointerdown', () => cut.dataset.drag = 1); cut.addEventListener('keydown', () => delete cut.dataset.drag);

/* ---------- loop: draw only when something changed, and adapt to slow computers ---------- */
const last = { key: '', t: 0, base: .0167, slow: 0, fast: 0, still: 0, crisp: false }; let clock = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last.t) / 1000; last.t = now; const dt = Math.min(.05, raw); clock += dt;
  /* phones: the thinning plays by itself once the section is in view, and rewinds when it is gone */
  const away = Math.abs(scrollY - tops[1][0]) / H; thinning = away > .98 ? 0 : away < .3 || thinning ? calm ? 9 : thinning + dt : 0;
  if (raw > .004) last.base = clamp(Math.min(raw, last.base * 1.004), .0155, .034);   // how often this screen refreshes
  const v = look();
  if (here === 'rhythm') { let left = Math.min(.25, raw); while (left > 0) { rhythm.step(Math.min(left, .02)); left -= .02; } drawControls(); drawTrace(); }
  else if (rhythm.held) up();
  if (bone) {
    const key = [v.thick.toFixed(3), v.shift.toFixed(3), v.B.toFixed(2), v.C.toFixed(2), v.band && [v.band.gone.toFixed(2), v.band.split.toFixed(3), v.band.pan.toFixed(3)]].join();
    if (v.shift < AWAY - .15 || last.key === '') {
      if (key !== last.key) {
        bone.view = v; bone.draw(W >= 820 && here === 'rhythm' ? 1.2 : 1); last.still = 0; last.crisp = false;
        if (raw > last.base * 1.7) { if (++last.slow > 5) { bone.scale = Math.max(W < 820 ? .4 : .27, bone.scale * .86); last.slow = 0; } last.fast = 0; }
        else { if (++last.fast > 90) { bone.scale = Math.min(W < 820 ? 1.2 : bone.best || 1, bone.scale * 1.1); last.fast = last.slow = 0; } }
      } else if (!last.crisp && (last.still += dt) > .3) { bone.view = v; bone.draw(1.5 / bone.scale, true); last.crisp = true; } else bone.refine();
    } else if (key !== last.key) { bone.view = v; bone.draw(.5); }
    last.key = key;
  } else { stage.classList.toggle('away', v.shift > 1); stage.classList.toggle('thin', v.thick > .74); }
  const beat = Math.exp(-((clock % 3.6) / .9)), near = 1 - sm(.3, 2, v.shift);
  const amount = here === 'rhythm' ? Math.max(rhythm.level, rhythm.sinceTap < 1.2 ? 1 - rhythm.sinceTap / 1.2 : 0) * (rhythm.avg > .4 ? .95 : .55) : here === 'hook' || here === 'close' || here === 'why' ? (calm ? .4 : beat * .6) : 0;
  drawBeads(dt, amount * near);
  placeTags(v.tags && v.shift < .5);
  if (bone && here === 'why') placeGrip(dt, v.band ? v.band.open : 0);
}
let rs; addEventListener('resize', () => { if (document.documentElement.clientWidth === W && Math.abs(stage.clientHeight - H) < 2) return; clearTimeout(rs); rs = setTimeout(measure, 120); });
new ResizeObserver(() => { const y = scrollY; scenes.forEach((s, i) => { const r = s.el.getBoundingClientRect(); tops[i] = [r.top + y, r.height]; }); }).observe($('main'));
measure(); drawControls(); drawTrace(); document.fonts?.ready.then(measure);
requestAnimationFrame(t => { last.t = t; frame(t); });
window.__site = { bone, rhythm };
})();
