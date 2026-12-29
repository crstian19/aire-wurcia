/** The day log, the month tabs and the chart tooltips of the data page. */
import { press } from './tabs';

const PAGE = 10;
const body = document.getElementById('log') as HTMLElement;
const more = document.getElementById('more') as HTMLButtonElement;
const stations = document.querySelectorAll<HTMLElement>('[data-station]');
const sorts = document.querySelectorAll<HTMLElement>('[data-sort]');
let station = stations[0]?.dataset['station'];
let sort = 'd';
let all = false;
let year = document.querySelector<HTMLElement>('[data-pick-year][aria-pressed=true]')?.dataset['pickYear'] ?? '';
function render() {
	const rows = [...body.querySelectorAll('tr')].sort((a, b) =>
		(sort === 'v' ? Number(b.dataset['v']) - Number(a.dataset['v']) : 0) || (b.dataset['d'] ?? '').localeCompare(a.dataset['d'] ?? ''));
	let n = 0;
	for (const r of rows) r.hidden = r.dataset['s'] !== station || !r.dataset['d']?.startsWith(year) || (++n > PAGE && !all);
	body.append(...rows);
	(body.closest('table') as HTMLElement).hidden = n === 0;
	more.hidden = n <= PAGE;
	more.textContent = all ? 'Ver menos' : `Ver los ${n} días`;
}
for (const b of stations) b.addEventListener('click', () => { station = b.dataset['station']; all = false; press(stations, b); render(); });
for (const b of sorts) b.addEventListener('click', () => { sort = b.dataset['sort'] ?? 'd'; press(sorts, b); render(); });
more.addEventListener('click', () => { all = !all; render(); });
document.addEventListener('yearchange', (e) => { year = (e as CustomEvent<{ year: string }>).detail.year; all = false; render(); });
render();

const months = document.querySelectorAll<HTMLElement>('[data-month]');
for (const b of months) b.addEventListener('click', () => {
	press(months, b);
	for (const m of months) document.getElementById(`m-${m.dataset['month']}`)?.toggleAttribute('hidden', m !== b);
});

for (const plot of document.querySelectorAll<HTMLElement>('.plot')) {
	const tips: { t: string; rows: string[] }[] = JSON.parse(plot.dataset['tips'] ?? '[]');
	const inset = Number(plot.dataset['inset']);
	const out = plot.querySelector('output') as HTMLElement;
	const cross = plot.querySelector<HTMLElement>('.cross');
	const cols = plot.querySelectorAll<HTMLElement>('.cols > div');
	let at = tips.length - 1;
	const show = (i: number) => {
		at = Math.max(0, Math.min(tips.length - 1, i));
		const tip = tips[at];
		if (!tip) return;
		const head = document.createElement('strong');
		head.textContent = tip.t;
		out.replaceChildren(head, ...tip.rows.map((r) => { const s = document.createElement('span'); s.textContent = r; return s; }));
		out.hidden = false;
		const x = inset + ((at + 0.5) / tips.length) * (plot.clientWidth - inset);
		out.style.left = `${Math.max(0, Math.min(plot.clientWidth - out.offsetWidth, x - out.offsetWidth / 2))}px`;
		if (cross) { cross.hidden = false; cross.style.left = `${x}px`; }
		cols.forEach((c, k) => { c.toggleAttribute('data-on', k === at); });
	};
	const hide = () => { out.hidden = true; if (cross) cross.hidden = true; for (const c of cols) c.removeAttribute('data-on'); };
	const point = (e: MouseEvent) => show(Math.floor(((e.clientX - plot.getBoundingClientRect().left - inset) / (plot.clientWidth - inset)) * tips.length));
	plot.addEventListener('pointermove', point);
	plot.addEventListener('click', point);
	plot.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
	document.addEventListener('pointerdown', (e) => { if (!plot.contains(e.target as Node)) hide(); });
	plot.addEventListener('focus', () => { if (plot.matches(':focus-visible')) show(at); });
	plot.addEventListener('blur', hide);
	plot.addEventListener('keydown', (e) => {
		const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
		if (step) { e.preventDefault(); show(at + step); }
	});
}
