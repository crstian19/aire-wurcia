import { WHO_PM25_DAY } from './air';

export interface StationYear { city: string; id: string; days: [day: string, value: number][] }
export interface CityYear { city: string; id: string; over: number; validDays: number }

/** About 82 % of a year. With fewer days the count would be too low to compare. */
export const MIN_YEAR_DAYS = 300;

/** Each city is judged by its worst station with enough days, worst city first. */
export function rankCities(stations: StationYear[]): CityYear[] {
	const worst = new Map<string, CityYear>();
	for (const { city, id, days } of stations) {
		if (days.length < MIN_YEAR_DAYS) continue;
		const row = { city, id, over: days.filter(([, v]) => v > WHO_PM25_DAY).length, validDays: days.length };
		if (row.over > (worst.get(city)?.over ?? -1)) worst.set(city, row);
	}
	return [...worst.values()].sort((a, b) => b.over - a.over || a.city.localeCompare(b.city, 'es'));
}

/** The city closest in population. Chosen before looking at its air, so the comparison is not cherry-picked. */
export function closestCity(home: string, population: Record<string, number>): string {
	const gap = (c: string) => Math.abs((population[c] ?? 0) - (population[home] ?? 0));
	const [first] = Object.keys(population).filter((c) => c !== home).sort((a, b) => gap(a) - gap(b));
	if (!first) throw new Error('No city to compare with');
	return first;
}
