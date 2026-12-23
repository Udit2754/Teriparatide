/* Magnets for laptops (phones use the browser's own scroll snapping, set in the CSS).
   When scrolling stops between two frames, the page glides to one of them: on to the next if you moved a quarter of the way there, otherwise it stays with you.
   It never locks: any new input stops the glide. Tall frames (the thinning bone, the history) can be travelled freely inside. */
(() => {
if (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 819px)').matches) return;
const sections = [...document.querySelectorAll('main > section')], touch = matchMedia('(pointer: coarse)').matches;
const REACH = touch ? .34 : .24, WAIT = touch ? 150 : 90;     // how far towards the next frame before it pulls, and quiet time in ms
let armed = false, pressed = false, glide = 0, timer = 0, quiet = 0;
let began = scrollY;                                          // where the page last rested. The browser may scroll before it reports the wheel, so this is not read then

const stop = () => { if (glide) cancelAnimationFrame(glide); glide = 0; };
const arm = () => { stop(); armed = true; wait(); };
const wait = () => { clearTimeout(timer); timer = setTimeout(settle, WAIT); };

/* resting places: the start of each frame, and for tall ones also the end */
function stops() {
  const list = [];
  for (const s of sections) { const top = s.getBoundingClientRect().top + scrollY, more = s.offsetHeight - innerHeight; list.push({ y: top, open: more > 2 }); if (more > 2) list.push({ y: top + more }); }
  return list;
}
function settle() {
  if (!armed || pressed || glide) return;
  armed = false; const y = scrollY, from = began; began = y;
  if ((window.visualViewport?.scale || 1) > 1.01) return;                                    // zoomed in to read
  const list = stops(), i = list.findIndex((s, k) => s.y <= y && (list[k + 1]?.y ?? 0) > y);
  if (i < 0) return;                                                                         // at the sources
  const a = list[i], b = list[i + 1]; if (a.open || y - a.y < 2 || b.y - y < 2) return;      // inside a tall frame, or already lined up
  const p = (y - a.y) / (b.y - a.y), down = y > from;
  const to = down ? p >= REACH || from > a.y + 2 ? b.y : from < a.y - 2 ? a.y : null : p <= 1 - REACH || from < b.y - 2 ? a.y : from > b.y + 2 ? b.y : null;
  if (to !== null) go(to);
}
function go(to) {
  const from = scrollY, d = to - from, ms = Math.min(720, 300 + Math.abs(d) * .7); let t0 = 0;
  const step = t => {
    t0 = t0 || t; const p = Math.min(1, (t - t0) / ms);
    scrollTo({ top: from + d * (1 - (1 - p) ** 3), behavior: 'instant' });
    if (p < 1) glide = requestAnimationFrame(step); else { glide = 0; began = scrollY; }
  };
  glide = requestAnimationFrame(step);
}

const on = (type, f) => addEventListener(type, f, { passive: true });
on('wheel', e => { if (!e.ctrlKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) arm(); });
on('touchstart', () => { stop(); pressed = true; });
on('touchmove', () => { armed = true; });
for (const t of ['touchend', 'touchcancel']) on(t, e => { pressed = e.touches.length > 0; wait(); });
on('pointerdown', () => { stop(); armed = false; });
on('keydown', e => {
  stop();
  if (e.target.closest?.('input, button, summary')) return;
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key)) arm();
});
on('scroll', () => {
  if (armed && !glide) wait();
  clearTimeout(quiet); quiet = setTimeout(() => { if (!armed && !glide) began = scrollY; }, 200);
});
})();
