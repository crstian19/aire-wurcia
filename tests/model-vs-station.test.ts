import { expect, it } from 'vitest';
import data from '../src/data/air.json';

it('modelVsStation holds the last 30 days and matches the calendar', () => {
	const last = data.calendar.slice(-30);
	expect(data.modelVsStation.map((r) => r.d)).toEqual(last.map((c) => c.d));
	expect(data.modelVsStation.map((r) => r.station)).toEqual(last.map((c) => c.v));
});
