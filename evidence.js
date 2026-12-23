/* The evidence: 200 women, one spine bone each. All start whole; over the trial 14 and 5 of them collapse. */
(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pairs = document.querySelector('#build .pairs'), key = document.querySelector('#build .key');
/* img/ev-bones.webp: 5 bones down, 10 pictures across: dark, then whole to collapsed in 9 steps */
const CW = 144, CH = 128, BODY = 101, STEPS = 8, art = new Image();
/* when each fracture happens, 0 to 1. Both groups run over the same time, at uneven intervals */
const WHEN = { 14: [0, .09, .13, .25, .31, .35, .47, .52, .61, .65, .77, .82, .92, 1], 5: [.06, .33, .45, .78, .95] };
const WAIT = .9, SPAN = 3.1, FALL = .55, END = WAIT + SPAN + FALL;
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const drop = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);   // quick, then settles; no bounce

const grids = [...pairs.querySelectorAll('.bones')].map(el => {
  const cv = document.createElement('canvas'), num = el.parentNode.querySelector('strong'), n = num.textContent;
  el.append(cv);
  /* the final number stays in place for screen readers and holds the width; the counting one sits on top */
  num.innerHTML = `<span>${n}</span><span aria-hidden="true"></span>`;
  return { el, cv, x: cv.getContext('2d'), live: num.lastChild, when: WHEN[n].map(w => WAIT + w * SPAN) };
});
let t = calm ? END : 0, warm = 0, hover = 0, seen = false, raf = 0, before = 0;

function draw() {
  const lit = Math.max(1 - ease((t - WAIT - .4) / (SPAN - .4)), warm * .3);   // how much light the healthy bones keep
  key.style.setProperty('--lit', lit.toFixed(3));
  for (const g of grids) {
    const count = String(g.when.filter(w => t >= w + .12).length); if (g.live.textContent !== count) g.live.textContent = count;
    if (!g.w || !art.complete) continue;
    const x = g.x; x.clearRect(-g.pad, -g.pad, g.w + 2 * g.pad, g.h + 2 * g.pad);
    for (let k = 99; k >= 0; k--) {   // from the back row forwards, so each bone stands in front of the ones behind
      const [X, Y, w, h, v, far] = g.at[k], hurt = k < g.when.length ? t - g.when[k] : -1;
      const light = hurt < 0 ? lit * (1 - .34 * far) : Math.max(lit * (1 - .34 * far), ease(hurt / .25));   // a broken bone stays lit
      const put = (c, a) => { x.globalAlpha = a; x.drawImage(art, c * CW, v * CH, CW, CH, X, Y, w, h); };
      if (light < 1) put(0, 1);
      if (light > .004) put(1 + (hurt > 0 ? Math.round(drop(hurt / FALL) * STEPS) : 0), light);
    }
  }
}
/* where each bone stands: 10 rows of 10 going back in space, both groups in one view. Bone 0 is front left */
function place(g, middle) {
  const back = g.w < 220 ? .82 : .66, size = Array.from({ length: 10 }, (_, r) => 1 / (1 + r / 9 * (1 / back - 1))), px = g.w / 10;
  const step = size.map(z => z ** 1.25), all = step.slice(0, 9).reduce((a, b) => a + b), s = px * 1.12 / BODY, top = CH * s * back * .39, base = g.h - CH * s * .39;
  g.at = []; let down = 0;
  for (let r = 0; r < 10; r++) {
    const z = size[r], y = base - down * (base - top); down += step[r] / all;
    for (let c = 0; c < 10; c++) {
      const i = r * 10 + c, w = CW * s * z, h = CH * s * z;
      g.at.push([middle + ((c + .5 + Math.sin(i * 5.3) * .03) * px - middle) * z - w / 2, y + Math.sin(i * 3.7) * px * .03 - h / 2, w, h, (i * 7 + r * 3) % 5, r / 9]);
    }
  }
}
function tick(now) {
  const dt = Math.min(.1, (now - before) / 1000); before = now;
  if (seen) t = Math.min(END, t + dt);
  warm += Math.sign(hover - warm) * Math.min(Math.abs(hover - warm), dt * 4);
  draw();
  raf = seen && t < END || warm !== hover ? requestAnimationFrame(tick) : 0;
}
const go = () => { if (!raf) { before = performance.now(); raf = requestAnimationFrame(tick); } };

/* press anywhere on the bones to run the trial again; pointing at them brings some light back */
if (!calm) {
  const again = document.createElement('button'); again.type = 'button'; again.className = 'again'; again.setAttribute('aria-label', 'Show the fractures happening again');
  again.onclick = () => { grids.forEach(g => g.cv.animate({ opacity: [1, 0, 1] }, 420)); setTimeout(() => { t = WAIT - .6; go(); }, 210); };
  again.onpointerenter = e => { if (e.pointerType === 'mouse') { hover = 1; go(); } };
  again.onpointerleave = () => { hover = 0; go(); };
  pairs.append(again);
  /* starts when most of the bones are in view, pauses when they are not, rewinds only once they are gone */
  new IntersectionObserver(list => {
    const e = list[list.length - 1], r = e.intersectionRatio;
    if (!e.isIntersecting) { seen = false; t = 0; draw(); } else if (r >= .7) { seen = true; go(); } else if (r < .3) seen = false;
  }, { threshold: [0, .3, .7] }).observe(pairs);
}
new ResizeObserver(() => {
  const d = Math.min(devicePixelRatio || 1, 2), gap = parseFloat(getComputedStyle(pairs).columnGap);
  for (const g of grids) {
    g.w = g.el.clientWidth; g.h = g.el.clientHeight; g.pad = Math.ceil(gap / 2);   // room for the shadows
    place(g, g === grids[0] ? g.w + gap / 2 : -gap / 2);
    g.cv.width = (g.w + 2 * g.pad) * d; g.cv.height = (g.h + 2 * g.pad) * d; g.cv.style.cssText = `inset:${-g.pad}px;width:${g.w + 2 * g.pad}px;height:${g.h + 2 * g.pad}px`;
    g.x.setTransform(d, 0, 0, d, g.pad * d, g.pad * d); g.x.imageSmoothingQuality = 'high';
  }
  draw();
}).observe(pairs);
art.onload = draw; art.src = 'img/ev-bones.webp';
})();
