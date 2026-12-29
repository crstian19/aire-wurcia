/** Marks the pressed tab of a group. */
export const press = (group: NodeListOf<Element>, on: Element) => { for (const b of group) b.setAttribute('aria-pressed', String(b === on)); };

// Says which side of a tab row has more tabs, so the stylesheet can fade that edge.
for (const row of document.querySelectorAll<HTMLElement>('.tabs')) {
	const mark = () => {
		const rest = row.scrollWidth - row.clientWidth - row.scrollLeft;
		row.dataset['more'] = [row.scrollLeft > 1 ? 'start' : '', rest > 1 ? 'end' : ''].join(' ').trim();
	};
	row.addEventListener('scroll', mark, { passive: true });
	new ResizeObserver(mark).observe(row);
}
