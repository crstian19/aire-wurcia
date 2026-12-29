import { LEVELS, level } from '../lib/air';
import { addDays, dotClass } from '../lib/calendar';
import { num, shortDate } from '../lib/format';

const values = (el: HTMLElement): (number | null)[] => JSON.parse(el.dataset['values'] ?? '[]');

/** Repaints a calendar with another city's year. Both years must start on the same day. */
export function paintCalendar(el: HTMLElement, next: (number | null)[], label: string) {
	el.dataset['values'] = JSON.stringify(next);
	el.setAttribute('aria-label', `${label}. Usa las flechas para recorrerlo.`);
	el.querySelectorAll('.calendar i').forEach((dot, i) => { dot.className = dotClass(next[i] ?? null); });
}

export function mountCalendar(el: HTMLElement) {
	const dots = [...el.querySelectorAll<HTMLElement>('.calendar i')];
	const out = el.querySelector('output') as HTMLElement;
	let at = dots.length - 1;
	const hide = () => { out.hidden = true; dots[at]?.removeAttribute('data-on'); };
	const show = (i: number) => {
		dots[at]?.removeAttribute('data-on');
		at = Math.max(0, Math.min(dots.length - 1, i));
		const dot = dots[at] as HTMLElement;
		const v = values(el)[at] ?? null;
		const head = document.createElement('strong');
		head.textContent = shortDate(addDays(el.dataset['start'] ?? '', at));
		out.replaceChildren(head, v === null ? ': sin datos suficientes' : `: ${num(v, 1)} µg/m³, ${LEVELS[level(v)].toLowerCase()}`);
		out.hidden = false;
		dot.setAttribute('data-on', '');
		const box = el.getBoundingClientRect(), d = dot.getBoundingClientRect();
		out.style.left = `${Math.max(0, Math.min(box.width - out.offsetWidth, d.left - box.left + d.width / 2 - out.offsetWidth / 2))}px`;
		out.style.top = `${d.top - box.top - out.offsetHeight - 8}px`;
	};
	const point = (e: MouseEvent) => {
		// The nearest dot, so the gaps between them do not flicker.
		const grid = (el.querySelector('.calendar') as HTMLElement).getBoundingClientRect();
		const weeks = Number(el.style.getPropertyValue('--weeks')), first = Number(el.style.getPropertyValue('--first')) - 1;
		const col = Math.floor(((e.clientX - grid.left) / grid.width) * weeks), row = Math.floor(((e.clientY - grid.top) / grid.height) * 7);
		const i = col * 7 + row - first;
		if (col < 0 || col >= weeks || row < 0 || row > 6 || i < 0 || i >= dots.length) hide(); else show(i);
	};
	el.addEventListener('pointermove', point);
	// A tap moves no pointer, and a finger "leaves" as soon as it lifts: keep the tooltip until a tap elsewhere.
	el.addEventListener('click', point);
	el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
	document.addEventListener('pointerdown', (e) => { if (!el.contains(e.target as Node)) hide(); });
	el.addEventListener('focus', () => { if (el.matches(':focus-visible')) show(at); });
	el.addEventListener('blur', hide);
	el.addEventListener('keydown', (e) => {
		const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
		if (e.key === 'Escape') hide();
		if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
		e.preventDefault();
		if (at + step >= 0 && at + step < dots.length) show(at + step);
	});
}
