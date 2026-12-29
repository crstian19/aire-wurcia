import { describe, expect, it } from 'vitest';
import type { Sample } from '../src/lib/air';
import { addDays } from '../src/lib/calendar';
import { buildReport, isPrevious, lastYear, reportProblems, type Series } from '../src/lib/report';
import { daysInYear, lungDays, yearFacts } from '../src/lib/years';

const STATIONS = [{ id: 'ref', name: 'San Basilio', town: 'Murcia' }, { id: 'two', name: 'Ronda Sur', town: 'Murcia' }];
/** Whole hours from `from` to `last`, 20 µg/m³ unless `value` says otherwise. */
function hours(from: string, last: string, value: (day: string) => number = () => 20): Sample[] {
	const out: Sample[] = [];
	for (let d = from; d <= last.slice(0, 10); d = addDays(d, 1)) for (let h = 0; h < 24; h++) {
		const hour = `${d}T${String(h).padStart(2, '0')}`;
		if (hour <= last) out.push({ hour, value: value(d), valid: true });
	}
	return out;
}
function at(last: string, value?: (day: string) => number) {
	const verified: Series = new Map(), recent: Series = new Map();
	for (const { id } of STATIONS) for (const p of ['pm25', 'pm10', 'no2']) {
		verified.set(`${id}:${p}`, hours('2025-01-01', '2026-01-01T00', value));
		recent.set(`${id}:${p}`, hours('2026-01-01', last, value));
	}
	return buildReport({ verified, recent, dust: new Map(), model: new Map(), lastHour: last, stations: STATIONS, regionalDays: [{ d: '2026-02-01' }] });
}

describe('New Year', () => {
	const first = at('2027-01-01T05');
	it('starts counting the new year on its first morning, with nothing measured yet', () => {
		expect(first.year).toBe(2027);
		expect(first.years.map((y) => [y.year, y.measured, y.over])).toEqual([[2027, 0, 0], [2026, 365, 365], [2025, 365, 365]]);
		expect(first.years[0]?.before).toEqual({ year: 2026, over: 365 });
	});
	it('has no worst day to show, instead of failing (regression: the build broke on 1 January)', () => {
		expect(yearFacts(first.years[0] as never)).toEqual({ run: { days: 0, end: '' }, worst: null });
	});
	it('keeps yearly limits on the last whole year', () => {
		expect([first.annualYear, first.pm25Year.year, first.law.year.pm25, first.regionalDays]).toEqual([2026, 2026, 20, 1]);
		expect(first.profiles).toMatchObject({ winter: { month: '2026-12' }, summer: { month: '2026-07' } });
	});
	it('fills the lungs with the last 12 months until the year is whole', () => {
		const { days, span } = lungDays(first.years, 2027);
		expect([days.length, days.at(-1)?.d, span]).toEqual([365, '2026-12-31', 'en los últimos 12 meses']);
		expect(lungDays(first.years, 2026)).toMatchObject({ span: 'en 2026' });
	});
	it('the model chart reaches back into December', () => expect(first.modelVsStation[0]?.d).toBe('2026-12-02'));
	it('counts the first day once it is over', () => {
		expect(at('2027-01-02T06').years[0]).toMatchObject({ year: 2027, measured: 1, over: 1, values: [20] });
	});
	it('moves the yearly limits to the new year when it has enough days', () => {
		expect([at('2027-10-20T06').annualYear, at('2027-11-05T06').annualYear]).toEqual([2026, 2027]);
	});
});

it('counts a day of 15.04 and its stored value still shows it is over 15', () => {
	const r = at('2027-01-03T06', (d) => (d === '2027-01-02' ? 15.04 : 15));
	expect(r.years[0]).toMatchObject({ over: 1, values: [15, 15.04] });
});
it('ignores the lone first hour of January that closes a verified file', () => {
	expect(lastYear(hours('2025-12-30', '2026-01-01T00'))).toBe(2025);
	expect(lastYear([])).toBe(0);
});
it('knows leap years', () => expect([2027, 2028].map(daysInYear)).toEqual([365, 366]));

describe('what may be published', () => {
	const now = Date.parse('2027-01-01T08:00:00Z');
	const good = at('2027-01-01T05');
	it('accepts fresh data over New Year', () => expect(reportProblems(good, at('2026-12-31T05'), now)).toEqual([]));
	it('accepts the first data ever', () => expect(reportProblems(good, null, now)).toEqual([]));
	it.each([
		['stale', at('2026-12-28T05'), null, /hours old/],
		['future', at('2027-01-02T05'), null, /future/],
		['older than the current data', at('2026-12-31T05'), good, /older than/],
		['a year that lost days', { ...good, years: good.years.map((y) => ({ ...y, measured: 100 })) }, good, /2026 went from 365 to 100/],
		['a year that vanished', { ...good, years: good.years.slice(0, 1) }, good, /2025 went from 365 to 0/],
		['another station that lost days', { ...good, years: good.years.map((y) => ({ ...y, others: y.others.map((o) => ({ ...o, measured: 0 })) })) }, good, /2025, station two, went from 365 to 0/],
		['PM10 that lost days', { ...good, pm10Years: [] }, good, /PM10 in 2025 went from 365 to 0/],
		['a missing yearly mean, which the page would show as zero', { ...good, law: { ...good.law, year: { ...good.law.year, no2: null } } }, null, /no no2 mean for 2026/],
		['a silent reference station', { ...good, stations: good.stations.map((s) => ({ ...s, pm25: null })) }, null, /reference station/],
	])('rejects %s', (_, next, previous, why) => expect(reportProblems(next, previous, now).join()).toMatch(why));
});

it('only compares with something that is a report', () => {
	expect([at('2027-01-01T05'), null, '<html>', {}, { lastHour: 'x', years: [{}] }].map(isPrevious)).toEqual([true, false, false, false, false]);
});
