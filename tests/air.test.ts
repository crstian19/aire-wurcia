import { describe, expect, it } from 'vitest';
import { annualMean, countYear, dailyMeans, dataEnd, hourlyProfile, level, localHour, longestRun, mergeDaily, type Sample, trailingMean } from '../src/lib/air';

const day = (d: string, n: number, value = 10, valid = true): Sample[] =>
	Array.from({ length: n }, (_, h) => ({ hour: `${d}T${String(h).padStart(2, '0')}`, value, valid }));

describe('dailyMeans', () => {
	it('needs 18 valid hours', () => {
		const m = dailyMeans([...day('2026-01-01', 17), ...day('2026-01-02', 18)]);
		expect([...m.keys()]).toEqual(['2026-01-02']);
	});
	it('ignores invalid and negative readings', () => {
		const bad = [...day('2026-01-01', 24, 900, false), ...day('2026-01-02', 24, -5)];
		expect(dailyMeans(bad).size).toBe(0);
	});
	it('does not count a repeated hour twice', () => {
		expect(dailyMeans([...day('2026-01-01', 10), ...day('2026-01-01', 10)]).size).toBe(0);
	});
});

describe('mergeDaily', () => {
	it('returns date order, so "the last 30 days" are really the last ones', () => {
		const m = mergeDaily(day('2025-12-31', 24), [...day('2026-12-28', 24), ...day('2026-12-29', 20)], '2026-12-29');
		expect([...m.keys()]).toEqual(['2025-12-31', '2026-12-28']);
	});
	it('prefers verified data for the same day', () => {
		expect(mergeDaily(day('2025-01-01', 24, 7), day('2025-01-01', 24, 99), '').get('2025-01-01')).toBe(7);
	});
});

describe('trailingMean', () => {
	it('uses only the last 24 hours', () => {
		const s = [...day('2026-01-01', 24, 100), ...day('2026-01-02', 24, 10)];
		expect(trailingMean(s, '2026-01-02T23')).toBe(10);
		expect(trailingMean(s, '2026-01-02T11')).toBe(55);
	});
	it('is null when the station has been silent', () => {
		expect(trailingMean(day('2026-01-01', 24), '2026-01-03T00')).toBeNull();
	});
});

describe('countYear', () => {
	const days = new Map([['2025-12-31', 99], ['2026-01-01', 45], ['2026-01-02', 46], ['2026-01-03', 80]]);
	it('counts strictly over the limit, inside the year', () => {
		const dust = new Map([['2026-01-02', 2], ['2026-01-03', 60]]);
		expect(countYear(2026, days, 45, dust)).toEqual({ year: 2026, validDays: 3, over: 2, dust: 1 });
	});
	it('rounds to the limit\'s own precision first, so 45.4 is not over 45', () => {
		const close = new Map([['2026-01-01', 45.4], ['2026-01-02', 45.6]]);
		expect(countYear(2026, close, 45, new Map()).over).toBe(1);
	});
	it('does not claim "no dust" when dust data is missing', () => {
		expect(countYear(2026, days, 45, new Map([['2026-01-02', 2]])).dust).toBeNull();
	});
});

describe('legal figures', () => {
	it('annual mean only looks at its own year', () => {
		expect(annualMean([...day('2025-12-31', 24, 90), ...day('2026-01-01', 24, 30)], 2026)).toBe(30);
		expect(annualMean([], 2026)).toBeNull();
	});
});

describe('hours', () => {
	it('matches the clock in winter and adds one hour in summer', () => {
		expect(localHour('2026-12-10T22')).toBe(22);
		expect(localHour('2026-07-10T22')).toBe(23);
	});
	it('leaves empty hours as null, not zero', () => {
		const p = hourlyProfile([{ hour: '2026-12-01T05', value: 7, valid: true }], '2026-12');
		expect(p[5]).toBe(7);
		expect(p[6]).toBeNull();
	});
});

it.each([[15, 3], [15.1, 2], [25, 2], [25.1, 1], [37.5, 1], [37.6, 0]])('level(%f) = %i', (v, l) => {
	expect(level(v)).toBe(l);
});

it('longestRun stops at clean days and at days without data', () => {
	const run = (vs: (number | null)[]) => longestRun(vs.map((v, i) => ({ d: `2026-01-0${i + 1}`, v })));
	expect(run([20, 20, 15, 16])).toEqual({ days: 2, end: '2026-01-02' });
	expect(run([20, null, 20, 20, 20])).toEqual({ days: 3, end: '2026-01-05' });
	expect(run([])).toEqual({ days: 0, end: '' });
});

it('tells when the data ends with the date of that same instant', () => {
	expect(dataEnd('2026-12-29T13')).toEqual({ day: '2026-12-29', time: '14:00' });
	expect(dataEnd('2026-12-29T23')).toEqual({ day: '2026-12-30', time: '0:00' });
	expect(dataEnd('2026-07-10T23')).toEqual({ day: '2026-07-11', time: '1:00' });
});
