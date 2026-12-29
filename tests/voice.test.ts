import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { buildEurope, buildNorms } from '../src/lib/norms';
import { buildTimeline } from '../src/lib/timeline';

const files = globSync('src/**/*.{astro,svelte,ts}');

test('one person made this site: the copy never says "we"', () => {
	expect(files.length).toBeGreaterThan(20);
	for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\b(hemos|nosotros|nuestr[oa]s?|usamos|comparamos|calculamos|miramos)\b/i);
});

test('each fact stresses one thing at most', () => {
	const { due, next } = buildEurope(2026, 5, 6);
	const texts = [
		...buildNorms({ no2Over: [{ year: 2018, mean: 41 }] }, '2026-12-28').flatMap((n) => [n.asks, n.fact, n.but ?? '']),
		...buildTimeline('2026-12-28').map((e) => e.body), ...due.map((e) => e.text), ...next.map((e) => e.text),
	];
	for (const t of texts) expect(t.split('**').length, t).toBeLessThanOrEqual(3);
});
