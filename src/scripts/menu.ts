/** The section menu of small screens. Wide ones show the same list as a sidebar. */
const bar = document.querySelector<HTMLElement>('.side');
const button = bar?.querySelector<HTMLElement>('.menu');
const list = bar?.querySelector<HTMLElement>('nav');
if (bar && button && list) {
	const isOpen = () => button.getAttribute('aria-expanded') === 'true';
	const open = (on: boolean) => button.setAttribute('aria-expanded', String(on));
	button.addEventListener('click', () => open(!isOpen()));
	document.addEventListener('pointerdown', (e) => { if (isOpen() && !bar.contains(e.target as Node)) open(false); });
	document.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape' || !isOpen()) return;
		open(false);
		button.focus();
	});

	let last = scrollY, jumpingUntil = 0;
	list.addEventListener('click', (e) => {
		if (!(e.target as Element).closest('a')) return;
		open(false);
		// The page scrolls to the section by itself: the bar must not come back over its heading.
		jumpingUntil = performance.now() + 1500;
		bar.classList.add('away');
	});
	addEventListener('scroll', () => {
		const y = scrollY, moved = y - last;
		if (Math.abs(moved) < 8 && y > 0) return;
		last = y;
		if (isOpen() || performance.now() < jumpingUntil) return;
		bar.classList.toggle('away', moved > 0 && y > bar.offsetHeight);
	}, { passive: true });
}
