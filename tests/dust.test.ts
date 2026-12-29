import { expect, it } from 'vitest';
import data from '../src/data/air.json';
import { badGrains, GRAIN_SEED, grainShare, grainsShown, measuredMean, pickGrains, shareGrains } from '../src/lib/dust';

const count = (g: Uint16Array, day: number) => g.filter((d) => d === day).length;

it('gives every day grains in proportion to its measurement', () => {
	const g = shareGrains([10, null, 30, 0, 60], 1000);
	expect([0, 1, 2, 3, 4].map((d) => count(g, d))).toEqual([100, 0, 300, 0, 600]);
});
it('hands out every grain, in date order, with the real year', () => {
	const values = data.years.find((y) => y.year === data.annualYear)?.values ?? [];
	const g = shareGrains(values, 60_000);
	expect(g).toHaveLength(60_000);
	expect(g.every((d, i) => i === 0 || d >= g[i - 1]!)).toBe(true);
	expect(values.every((v, d) => (v ?? 0) > 0 || count(g, d) === 0)).toBe(true);
});
it('has nothing to share without data', () => expect(shareGrains([null, 0], 100)).toHaveLength(0));

it('takes the yearly mean of measured days and ignores nulls', () => {
	expect(measuredMean([10, null, 30])).toBe(20);
	expect(measuredMean([null, null])).toBeNull();
	expect(measuredMean([])).toBeNull();
});
it('shows a share of the home grains equal to the means ratio', () => {
	expect(grainShare([10, 20], [15, 15])).toBeCloseTo(1);
	expect(grainShare([20, 20], [10, 10])).toBeCloseTo(0.5);
	expect(grainsShown(1_000, [20, 20], [10, 10])).toBe(500);
});
it('more dust than home is clamped to all grains, never more', () => {
	expect(grainShare([10, 10], [40, 60])).toBe(1);
	expect(grainsShown(1_000, [10, 10], [40, 60])).toBe(1_000);
});
it('nulls do not count as clean days in either city', () => {
	expect(grainShare([null, 20, null], [10, null])).toBeCloseTo(0.5);
	expect(grainShare([null, null], [10])).toBe(0);
	expect(grainShare([10], [null, null])).toBe(0);
});
it('keeps a stable subset for the same city seed and count', () => {
	const a = pickGrains(1_000, 370, GRAIN_SEED);
	const b = pickGrains(1_000, 370, GRAIN_SEED);
	expect(Array.from(a)).toEqual(Array.from(b));
	expect(a).toHaveLength(370);
	expect(new Set(a).size).toBe(370);
});
it('spreads the kept grains over the whole lung instead of cutting the ends', () => {
	const total = 4_000, count = 1_000;
	const pick = Array.from(pickGrains(total, count, GRAIN_SEED));
	expect(pick.every((i, k) => k === 0 || i > pick[k - 1]!)).toBe(true);
	expect(pick[0]!).toBeLessThan(total * 0.02);
	expect(pick.at(-1)!).toBeGreaterThan(total * 0.98);
	const quarters = [0, 1, 2, 3].map((q) => pick.filter((i) => Math.floor((i / total) * 4) === q).length);
	for (const n of quarters) {
		expect(n).toBeGreaterThan(count * 0.2);
		expect(n).toBeLessThan(count * 0.3);
	}
});
it('keeps everything when asked for every grain, or none when asked for zero', () => {
	expect(Array.from(pickGrains(50, 50, GRAIN_SEED))).toEqual(Array.from({ length: 50 }, (_, i) => i));
	expect(Array.from(pickGrains(50, 0, GRAIN_SEED))).toEqual([]);
	expect(Array.from(pickGrains(50, 99, GRAIN_SEED))).toHaveLength(50);
	expect(Array.from(pickGrains(50, -5, GRAIN_SEED))).toEqual([]);
});
it('marks grains of days over the limit, and only those', () => {
	const bad = badGrains([10, null, 20, 15, 30], 1_000, 15);
	const dayShare = shareGrains([10, null, 20, 15, 30], 1_000);
	expect(bad).toHaveLength(1_000);
	for (let i = 0; i < bad.length; i++) {
		const v = [10, null, 20, 15, 30][dayShare[i] ?? 0] ?? 0;
		expect(bad[i]).toBe(v > 15 ? 1 : 0);
	}
	expect(Array.from(badGrains([null, 0], 100, 15))).toEqual(new Array(100).fill(0));
});

it('shows the expected share for the real city calendars', () => {
	const home = data.years.find((y) => y.year === data.annualYear)?.values ?? [];
	expect(grainShare(home, home)).toBe(1);
	const shown = grainsShown(60_000, home, home);
	expect(shown).toBe(60_000);
});
