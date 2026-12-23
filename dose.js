/* The daily dose. One number, the hour since the injection, moves the pen, the hormone and the marker on the curve.
   main.js calls dose.draw(W) when the page is measured. */
(() => {
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const sec = $('#taken'), flesh = $('#taken .flesh'), pen = $('#taken .pen'), cv = $('#taken canvas'), cx = cv.getContext('2d'), svg = $('#daycurve'), hour = $('#hour');
const PEAK = .5, FADE = 1.5, DAY = 6.2;                                             // hours to the peak, then how fast the level falls
const level = t => t < PEAK ? Math.sin(t / PEAK * Math.PI / 2) : Math.exp(-(t - PEAK) * FADE);
const secs = h => Math.cbrt(h / 24) * DAY;                               // when hour h comes up on screen, in seconds: the clock is eased
const LEAN = 62 * Math.PI / 180, LIFT = 1.2;                             // the pen leans 62 degrees and lifts 1.2 units out of the skin

/* ---------- the way out: the hormone seeps along the gaps between the fat lobules ----------
   Points (x, y in 1/50 unit from the foot of the needle, then the point it came from), traced from the picture of the tissue. */
const pts = '-3 -32 -1 1 -30 0 3 -30 1 5 -29 2 6 -26 3 -4 -24 1 -4 -21 5 -4 -32 0 -15 -39 7 15 -36 3 15 -37 9 -9 -35 0 -20 -40 11 -21 -41 12 -25 -45 13 14 -41 2 16 -45 15 16 -49 16 -8 -21 5 -19 -20 18 -26 -40 12 -37 -40 20 22 -54 16 24 -55 22 24 -59 23 13 -50 15 5 -61 25 -30 -29 20 -29 -40 20 -40 -41 28 -46 -45 29 -49 -48 30 -21 -43 13 -12 -54 32 -5 -57 33 22 -56 22 16 -67 35 26 -55 23 33 -55 37 36 -54 38 22 -39 9 34 -30 40 39 -31 41 -12 -59 33 -11 -66 43 -12 -67 44 -53 -46 30 -54 -43 46 -55 -36 47 -61 -46 46 -64 -49 49 22 -60 22 13 -71 51 6 -80 52 35 -29 41 34 -18 54 33 -16 55 29 -59 37 34 -70 57 -19 -64 43 -30 -66 59 35 -30 41 46 -37 61 51 -44 62 -15 -77 44 -16 -79 64 42 -57 38 54 -56 66 56 -64 67 61 -55 67 66 -51 69 -51 -34 47 -44 -24 71 19 -82 52 -49 -50 29 -55 -61 74 -62 -67 75 51 -39 62 63 -35 77 64 -35 78 -67 -49 49 -78 -39 80 66 -60 69 70 -60 82 81 -56 83 67 -62 82 79 -71 85 80 -71 86 -65 -50 49 -69 -50 88 -80 -59 89 -80 -60 90 45 -16 55 55 -20 92 -16 -81 64 -28 -82 94 -67 -57 88 -74 -69 96 -75 -70 97 -75 -76 98 69 -49 69 76 -37 100 79 -34 101 -45 -70 75 -42 -81 103 -81 -75 98 -86 -75 105 -90 -77 106 -67 -77 97 -58 -82 108 -85 -80 105 -81 -90 110 64 -34 78 75 -29 112 84 -19 113 74 -60 82 85 -53 115 95 -54 116 97 -54 117 -90 -75 106 -95 -74 119 -106 -73 120 -108 -71 121 -108 -70 122 -92 -75 119 -104 -85 124 -111 -73 121 -122 -74 126 -124 -75 127 -81 -59 90 -90 -48 129 -96 -37 130 -99 -44 131 -110 -69 122 -112 -57 133 -115 -48 134 81 -30 101 88 -19 136 95 -12 137 101 -20 138 106 -61 117 115 -55 140 -105 -30 131 -116 -29 142 -119 -29 143 85 -73 86 96 -71 145 108 -73 146 119 -73 147 130 -70 148 130 -62 149 140 -67 149 151 -61 151 -115 -55 134 -126 -54 153 -137 -53 154 -129 -75 127 -130 -75 156 -141 -74 157 -153 -69 158 -156 -70 159 84 -39 101 95 -34 161 106 -30 162 117 -31 163 125 -36 164 124 -28 164 135 -18 166 -139 -84 156 -150 -85 168 -161 -84 169 -172 -77 170 -184 -75 171 -185 -75 172 -189 -71 173 -125 -32 143 -136 -34 175 -147 -35 176 119 -31 164 130 -21 178 141 -21 179 153 -26 180 151 -30 181 141 -67 149 153 -60 183 164 -54 184 175 -49 185 186 -49 186 189 -41 187 -191 -75 173 -192 -74 189 -204 -74 190 -215 -70 191 -217 -67 192 -216 -65 193 164 -18 181 163 -11 195 -154 -59 159 -162 -49 197 -164 -46 198 -161 -35 199 -172 -34 200 -199 -80 189 -204 -87 202 157 -64 184 169 -65 204 180 -62 205 191 -67 206 196 -50 187 206 -51 208 213 -45 209 216 -44 210 205 -59 208 215 -70 212 -165 -46 198 -176 -54 214 -187 -49 215 -191 -67 172 -201 -60 217 -209 -51 218 -210 -40 219 174 -12 195 184 -19 221 213 -40 210 215 -29 223 215 -18 224 -224 -56 193 -233 -45 226 -241 -36 227 213 -51 209 224 -49 229 226 -46 230 238 -39 231 249 -35 232 -222 -74 192 -233 -84 234 -242 -75 235 -254 -73 236 235 -51 230 244 -57 238 255 -64 239'.split(' ').map(Number);
const ends = '4 6 8 10 14 17 19 21 24 26 27 31 34 36 39 42 45 48 50 53 56 58 60 63 65 68 70 72 73 76 79 81 84 87 91 93 95 99 102 104 107 109 111 114 118 123 125 128 132 135 139 141 144 150 152 155 160 165 167 174 177 182 188 194 196 201 203 207 211 213 216 220 222 225 228 233 237 240'.split(' ').map(Number);   // nearest first
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const dots = ends.map((e, i) => {
  const way = []; for (let k = e; k >= 0; k = pts[k * 3 + 2]) way.unshift([pts[k * 3] / 50, pts[k * 3 + 1] / 50, 0]);
  for (let k = 1; k < way.length; k++) way[k][2] = way[k - 1][2] + Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]);
  const q = 1 - (i + .6) / ends.length * .97;                            // this dot is there while the level is above q; the farthest leave first and last longest
  return { way, long: way[way.length - 1][2], from: Math.asin(q) / Math.PI * 2 * PEAK, to: PEAK - Math.log(q) / FADE, r: .08 + .036 * rnd() };   // it fades away over about a second
});

/* ---------- measure and build ---------- */
let U = 0, w = 0, base = 0, top = 0, lens = [], full = 0, el = {};
const bead = new Image(); bead.src = 'img/bead-signal-0.webp'; bead.onload = () => show();
const curveY = v => base - v * (base - top);
function draw(W) {
  const tall = W < 820, box = svg.getBoundingClientRect(), h = box.height; w = box.width; base = h - 30; top = 15; U = flesh.offsetWidth / 23;
  const hr = w / 24, x3 = 3 * hr; let d = '', px, py; lens = [0];
  for (let i = 0; i <= 480; i++) { const x = i / 20 * hr, y = curveY(level(i / 20)); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); if (i) lens[i] = lens[i - 1] + Math.hypot(x - px, y - py); px = x; py = y; }
  full = lens[480] + 2;
  const marks = [0, 6, 12, 18, 24].map(t => `<path d="M${t * hr} ${base}v8" stroke="#a8685d" stroke-width="2"/><text x="${t * hr}" y="${h - 4}" text-anchor="${t === 0 ? 'start' : t === 24 ? 'end' : 'middle'}">${t === 0 ? 'Injection' : tall ? t + 'h' : t + ' hours'}</text>`).join('');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path d="M0 ${base}H${w}" stroke="#8d4a42" stroke-width="2"/>${marks}<path class="line" d="${d}" fill="none" stroke="#d9f43c" stroke-width="${tall ? 4 : 5}" stroke-linejoin="round" stroke-dasharray="${full} ${full}"/>
  <g><text x="${hr / 2 + (tall ? 24 : 30)}" y="${top + 6}" font-weight="500">Peak at about 30 minutes</text></g>
  <g><path d="M${x3} ${base - 14}V${base - (tall ? 44 : 58)}" stroke="#fbeedd" stroke-width="2"/><text x="${x3 + (tall ? 0 : 10)}" y="${base - (tall ? 51 : 45)}" font-weight="500">Too low to measure within 3 hours</text></g>
  <g><text x="${w * .62}" y="${base - 18}" text-anchor="middle">Quiet until the next dose</text></g>
  <g class="mark"><circle class="ring" r="18" fill="none" stroke="#fbeedd" stroke-width="3"/><circle r="13" fill="#fbeedd"/><circle r="10" fill="#3f1013"/><circle r="6" fill="#fbeedd"/></g>`;
  const [a, b, c, m] = svg.querySelectorAll('g'); el = { line: svg.querySelector('.line'), tags: [a, b, c], mark: m };
  /* the layer names sit inside their layers: at the right edge, or on phones, where the pen is, at the left */
  const edge = parseFloat(getComputedStyle(sec).paddingLeft);
  flesh.querySelectorAll('span').forEach((s, i) => {
    const left = (tall ? edge : W - edge - s.offsetWidth) - flesh.offsetLeft, x = (left + s.offsetWidth / 2) / U - 13;
    const skin = 1.05 * sm(-11, 8, x) - .5 + .06 * Math.sin(.9 * x + .4) + .025 * Math.sin(2.3 * x + 1);
    s.style.transform = `translate(${left}px,${(1.25 - (skin - [.19, 1.2, 2.45 - (tall ? .3 : 0)][i]) * .94) * U - s.offsetHeight / 2}px)`;
  });
  const k = Math.min(devicePixelRatio || 1, 2); cv.width = 11.6 * U * k; cv.height = 2.5 * U * k; cx.setTransform(U * k, 0, 0, -U * k, 5.8 * U * k, .3 * U * k);   // canvas in tissue units, y up
  show();
}

/* ---------- one hour of the day ---------- */
let t = PEAK, lift = 0, drawn = 1, seen = 1, lit = -1;
function show() {
  if (!U) return;
  cx.clearRect(-6, -3, 12, 4);
  if (bead.width) for (const b of dots) {
    if (t <= b.from || t >= b.to) continue;
    let go = b.long * (1 - Math.exp(-(t - b.from) / .3)), k = 1; while (k < b.way.length - 1 && b.way[k][2] < go) k++;
    const p = b.way[k - 1], n = b.way[k], f = (go - p[2]) / (n[2] - p[2]), x = p[0] + (n[0] - p[0]) * f, y = p[1] + (n[1] - p[1]) * f;
    const left = secs(b.to) - secs(t), a = sm(0, Math.min(1.2, .7 * (secs(b.to) - secs(b.from))), left);   // melts away: wider and fainter
    const r = b.r * (.4 + .6 * sm(0, .06, t - b.from)) * (1 + .5 * (1 - a)); cx.globalAlpha = a;
    cx.fillStyle = 'rgba(74,23,25,.35)'; cx.beginPath(); cx.arc(x + r * .3, y - r * .4, r * .95, 0, 7); cx.fill();
    cx.fillStyle = '#d9f43c'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); const all = cx.globalAlpha; cx.globalAlpha = all * .55;   // flat hormone colour, softly shaded
    cx.save(); cx.translate(x, y); cx.scale(1, -1); cx.drawImage(bead, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2); cx.restore();
  }
  cx.globalAlpha = 1;
  const a = LEAN - parseFloat(getComputedStyle(pen).getPropertyValue('--turn')) * Math.PI / 180;
  pen.style.transform = `translate(${Math.cos(a) * LIFT * U * lift}px,${-Math.sin(a) * LIFT * U * lift}px) rotate(var(--turn))`;
  el.line.setAttribute('stroke-dashoffset', drawn ? 0 : full - lens[Math.round(t * 20)]);
  el.mark.setAttribute('transform', `translate(${t / 24 * w} ${curveY(level(t))})`); el.mark.style.opacity = seen;
  const on = t < .2 ? -2 : t < 1.4 ? 0 : t < 6 ? 1 : 2; if (on !== lit) el.tags.forEach((g, i) => { g.style.opacity = i === on ? 1 : .64; }); lit = on;
}
const out = h => sm(.8, 2.3, h) * (1 - sm(23, 24, h));                    // the pen is in the skin only around the injection

/* ---------- three days, then rest at the peak ----------
   The axis is true; only the clock is eased (hour = 24u^3), so the first 3 hours take half of the day on screen. */
const PRESS = .8, DAYS = 3; let clock = 0, day = 0, mine = false, want = PEAK, raf = 0, before = 0;
function play(dt) {
  clock += dt; const last = day === DAYS;
  if (clock < PRESS) { lift = 1 - sm(.1, PRESS, clock); seen = day ? Math.abs(1 - 2 * sm(.05, .7, clock)) : 1; t = day && clock < .375 ? 24 : 0; }
  else { const u = clock - PRESS; seen = 1; t = last ? PEAK * (1 - (1 - Math.min(1, u / 2)) ** 2) : 24 * Math.min(1, u / DAY) ** 3; lift = last ? 0 : sm(.8, 2.3, t); if (last && u >= 2) return false; if (u >= DAY) { day++; clock = 0; drawn = 1; } }
  return true;
}
function frame(now) {
  const dt = Math.min(.05, (now - before) / 1000); before = now; let more;
  if (mine) { const gap = want - t; more = Math.abs(gap) > .004; t = more && !calm ? t + gap * Math.min(1, dt * 14) : want; lift = out(t); }
  else { more = play(dt); const v = Math.round(t * 4) / 4; if (+hour.value !== v) { hour.value = v; say(); } }
  show(); raf = more ? requestAnimationFrame(frame) : 0;
}
const run = () => { if (!raf) { before = performance.now(); raf = requestAnimationFrame(frame); } };
const say = () => hour.setAttribute('aria-valuetext', hour.value + (hour.value === '1' ? ' hour' : ' hours'));
hour.addEventListener('input', () => { mine = true; drawn = seen = 1; want = +hour.value; say(); run(); });
hour.addEventListener('pointerdown', () => { if (!mine) { mine = true; drawn = seen = 1; want = t; } });
if (!calm) {
  sec.classList.add('early'); t = 0; lift = 1; drawn = 0;   // early: a lifted pen would reach into the frame above, so it stays hidden until this one arrives hour.value = 0; say();
  new IntersectionObserver(es => { const e = es[es.length - 1]; sec.classList.toggle('early', e.intersectionRatio <= .6 && lift > .1); if (e.intersectionRatio > .6) { if (mine || day < DAYS || clock < PRESS + 2) run(); } else { cancelAnimationFrame(raf); raf = 0; } }, { threshold: [0, .6, .7] }).observe(sec);
}
for (const im of flesh.querySelectorAll('img')) im.decode?.().catch(() => {});   // ready before you scroll here
window.dose = { draw };
})();
