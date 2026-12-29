import { expect, it } from 'vitest';
import data from '../src/data/air.json';
import { dated } from '../src/lib/years';

it('modelVsStation holds the last 30 days, also across New Year, and matches the calendars', () => {
	const last = [...data.years].reverse().flatMap(dated).slice(-30);
	expect(data.modelVsStation.map((r) => r.d)).toEqual(last.map((c) => c.d));
	expect(data.modelVsStation.map((r) => r.station)).toEqual(last.map((c) => c.v));
});
