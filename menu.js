/* The pill in the corner: names the current frame, opens into the list on hover, tap or keyboard. */
(() => {
const nav = document.getElementById('menu'), btn = nav.querySelector('button'), name = btn.firstElementChild, list = nav.querySelector('ol'), links = [...nav.querySelectorAll('a')];
const mouse = matchMedia('(hover: hover) and (pointer: fine)'); let timer = 0, hovered = 0, current = name.textContent;
const size = () => { if (nav.classList.contains('open')) return; nav.style.setProperty('--w', Math.ceil(name.offsetWidth) + 'px'); nav.style.setProperty('--h', list.offsetHeight + 'px'); };
const open = on => { clearTimeout(timer); nav.classList.toggle('open', on); name.textContent = on ? 'Go to' : current; btn.setAttribute('aria-expanded', on); size(); };
nav.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && mouse.matches && !nav.classList.contains('open')) hovered = performance.now(); if (e.pointerType === 'mouse' && mouse.matches) open(true); });
nav.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && mouse.matches) timer = setTimeout(open, 220, false); });
btn.addEventListener('click', () => { if (performance.now() - hovered > 400) open(!nav.classList.contains('open')); });   // a click right after the hover opened it doesn't shut it again
nav.addEventListener('click', e => { if (e.target.closest('a')) { open(false); btn.blur(); } });
nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget) && !nav.matches(':hover')) open(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { open(false); btn.focus(); } });
addEventListener('pointerdown', e => { if (!nav.contains(e.target)) open(false); });
const mark = id => links.forEach(a => { const on = a.hash === '#' + id; if (on) { a.setAttribute('aria-current', 'true'); current = a.textContent; if (!nav.classList.contains('open')) { name.textContent = current; size(); } } else a.removeAttribute('aria-current'); });
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) mark(e.target.id); }), { rootMargin: '-50% 0px -49% 0px' });
document.querySelectorAll('main > section').forEach(s => seen.observe(s));
size(); document.fonts?.ready.then(size); addEventListener('resize', size);
})();
