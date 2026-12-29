import { expect, it } from 'vitest';
import { bold } from '../src/lib/format';
import { buildEurope, buildNorms } from '../src/lib/norms';
import { buildTimeline } from '../src/lib/timeline';

it('bold marks the words between asterisks and escapes the rest', () => {
	expect(bold('a **b** c **d**')).toBe('a <strong>b</strong> c <strong>d</strong>');
	expect(bold('**<img src="x">** & **')).toBe('<strong>&lt;img src=&quot;x&quot;&gt;</strong> &amp; **');
});

it('leaves no stray asterisk in the texts of the site', () => {
	const day = '2026-12-29';
	const europe = buildEurope(2026, 5, 6);
	const texts = [
		...buildNorms({ no2Over: [{ year: 2013, mean: 43 }] }, day).flatMap((n) => [n.asks, n.fact, n.but ?? '']),
		...[...europe.due, ...europe.next].map((e) => e.text),
		...buildTimeline(day).map((e) => e.body),
	];
	for (const t of texts) expect(bold(t)).not.toContain('*');
});
