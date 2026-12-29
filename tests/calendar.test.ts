import { expect, it } from 'vitest';
import { addDays, dotClass, monthColumns, weekday } from '../src/lib/calendar';

it('starts weeks on Monday', () => {
	expect([weekday('2026-12-28'), weekday('2026-01-01'), weekday('2026-12-27')]).toEqual([0, 3, 6]);
});
it('never paints a day inside the WHO guideline, nor a day without data as clean', () => {
	expect([0, 15, 15.1, 25, 25.1, 37.5, 37.6, null].map(dotClass)).toEqual(['', '', 'mid', 'mid', 'high', 'high', 'worst', 'none']);
});
it('puts each month over the week of its 1st', () => {
	const { weeks, months } = monthColumns('2026-01-01', 362);
	expect(weeks).toBe(53);
	expect(months.map((m) => m.label)).toEqual(['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']);
	for (const [i, m] of months.entries()) {
		const first = `2026-${String(i + 1).padStart(2, '0')}-01`;
		const monday = addDays('2026-01-01', m.column * 7 - weekday('2026-01-01'));
		expect(first >= monday && first < addDays(monday, 7)).toBe(true);
	}
});
it('copes with a leap year that needs 54 columns', () => expect(monthColumns('2012-01-01', 366).weeks).toBe(54));
