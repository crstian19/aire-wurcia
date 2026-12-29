import { expect, it } from 'vitest';
import data from '../src/data/cities.json';
import { closestCity, MIN_YEAR_DAYS, rankCities, type StationYear } from '../src/lib/cities';

const station = (city: string, id: string, bad: number, total = 350): StationYear =>
	({ city, id, days: Array.from({ length: total }, (_, i) => [`d${i}`, i < bad ? 15.1 : 15]) });

it('keeps the worst station of each city, worst city first', () => {
	expect(rankCities([station('A', 'a1', 5), station('B', 'b1', 40), station('A', 'a2', 9)]).map((r) => [r.id, r.over])).toEqual([['b1', 40], ['a2', 9]]);
});
it('leaves out stations with too few days, even the worst ones', () => {
	expect(rankCities([station('A', 'a1', 200, MIN_YEAR_DAYS - 1), station('A', 'a2', 0)])).toEqual([{ city: 'A', id: 'a2', over: 0, validDays: 350 }]);
});
it('picks the closest population, above or below', () => {
	expect(closestCity('M', { M: 100, X: 140, Y: 70, Z: 500 })).toBe('Y');
	expect(() => closestCity('M', { M: 1 })).toThrow();
});
it('publishes the closest city in size, and a full calendar per city that matches the ranking', () => {
	expect(data.peer).toBe(closestCity('Murcia', data.population));
	expect(Object.keys(data.calendars)).toEqual(data.ranking.map((r) => r.city));
	for (const row of data.ranking) {
		const days = data.calendars[row.city as 'Murcia'];
		expect(days).toHaveLength(365);
		expect(days.filter((v) => (v ?? 0) > 15)).toHaveLength(row.over);
		expect(days.filter((v) => v !== null)).toHaveLength(row.validDays);
	}
});
