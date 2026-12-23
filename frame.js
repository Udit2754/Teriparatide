/* Phones: fix the height of a frame once, in pixels.
   Some browsers (Chrome on iPhone) resize the page when their bars hide, which would shift every section mid-scroll. */
(() => {
const root = document.documentElement, probe = document.getElementById('probe');
let width = 0;
function lock() {
  if (root.clientWidth === width) return;                 // only a rotation or a real resize counts, not the bars
  width = root.clientWidth;
  root.style.removeProperty('--small'); root.style.removeProperty('--full');
  if (width >= 820) return;
  let small = probe.clientHeight; probe.style.height = 'var(--full)';
  let full = probe.clientHeight; probe.style.height = '';
  if (/iP(hone|od)/.test(navigator.userAgent) && innerWidth < innerHeight) {
    // measured on an iPhone: Chrome takes about 177px of the screen with its bars, about 90px once they shrink
    if (screen.height >= 780) small = Math.min(small, screen.height - 177);
    full = Math.max(full, screen.height - 90);
  }
  root.style.setProperty('--small', small + 'px'); root.style.setProperty('--full', full + 'px');
}
lock(); addEventListener('resize', lock);
})();
