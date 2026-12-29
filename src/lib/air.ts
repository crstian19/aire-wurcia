/** Pure air-quality rules. Every number shown on the site goes through here. */

export interface Sample {
	/** Start of the hour, station clock (UTC+1 all year), as "YYYY-MM-DDTHH" */
	hour: string;
	value: number;
	valid: boolean;
}

/** WHO 2021 24-hour guideline for PM2.5, µg/m³ */
export const WHO_PM25_DAY = 15;
/** Directive (EU) 2024/2881, daily limits applying from 2030 */
export const EU2030 = { pm10: 45, pm25: 25, allowedDays: 18 } as const;
/** A daily mean needs at least 75 % of its hours */
export const MIN_HOURS = 18;
/** About 82 % of a year. With fewer days the count would be too low to compare. */
export const MIN_YEAR_DAYS = 300;
/** CAMS surface dust, daily mean, from which a day counts as "probable dust" */
export const DUST_DAY = 10;

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const usable = (s: Sample) => s.valid && Number.isFinite(s.value) && s.value >= 0;

export function dailyMeans(samples: Sample[]): Map<string, number> {
	const byDay = new Map<string, Map<string, number>>();
	for (const s of samples) {
		if (!usable(s)) continue;
		const day = s.hour.slice(0, 10);
		const hours = byDay.get(day) ?? new Map<string, number>();
		hours.set(s.hour, s.value);
		byDay.set(day, hours);
	}
	const out = new Map<string, number>();
	for (const [day, hours] of [...byDay].sort(([a], [b]) => a.localeCompare(b))) {
		if (hours.size >= MIN_HOURS) out.set(day, mean([...hours.values()]));
	}
	return out;
}

/** Joins both datasets in date order. Verified data wins, and the unfinished day is left out. */
export function mergeDaily(verified: Sample[], recent: Sample[], unfinishedDay: string): Map<string, number> {
	const all = new Map([...dailyMeans(recent), ...dailyMeans(verified)]);
	all.delete(unfinishedDay);
	return new Map([...all].sort(([a], [b]) => a.localeCompare(b)));
}

/** Mean of the 24 hours ending at `last` (inclusive); null when too few are valid. */
export function trailingMean(samples: Sample[], last: string): number | null {
	const end = Date.parse(`${last}:00:00Z`);
	const hours = new Map<string, number>();
	for (const s of samples) {
		if (!usable(s)) continue;
		const age = (end - Date.parse(`${s.hour}:00:00Z`)) / 3_600_000;
		if (age >= 0 && age < 24) hours.set(s.hour, s.value);
	}
	return hours.size >= MIN_HOURS ? mean([...hours.values()]) : null;
}

export interface YearCount {
	year: number;
	validDays: number;
	/** Days over the limit */
	over: number;
	/** Of those, days with probable Saharan dust; null when there is no dust data */
	dust: number | null;
}

/** Legal limits are whole numbers, so the mean is rounded to one before comparing. */
export const exceeds = (value: number, limit: number) => Math.round(value) > limit;

export function countYear(
	year: number,
	days: Map<string, number>,
	limit: number,
	dust: Map<string, number>,
): YearCount {
	const own = [...days].filter(([d]) => d.startsWith(`${year}-`));
	const over = own.filter(([, v]) => exceeds(v, limit));
	const classified = over.every(([d]) => dust.has(d));
	return {
		year,
		validDays: own.length,
		over: over.length,
		dust: classified ? over.filter(([d]) => (dust.get(d) ?? 0) >= DUST_DAY).length : null,
	};
}

/** Station clock (UTC+1) to the hour people in Murcia see on their phone. */
export function localHour(hour: string): number {
	const instant = new Date(Date.parse(`${hour}:00:00Z`) - 3_600_000);
	return Number(
		new Intl.DateTimeFormat('en-GB', {
			timeZone: 'Europe/Madrid',
			hour: '2-digit',
			hourCycle: 'h23',
		}).format(instant),
	);
}

/** When the data ends, on a clock in Murcia. The hour is named by its start in UTC+1, so its end in UTC reads the same. */
export function dataEnd(lastHour: string): { day: string; time: string } {
	const end = new Date(`${lastHour}:00:00Z`);
	return {
		day: end.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }),
		time: end.toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid', hour: 'numeric', minute: '2-digit' }),
	};
}

export function hourlyProfile(samples: Sample[], month: string): (number | null)[] {
	const buckets: number[][] = Array.from({ length: 24 }, () => []);
	for (const s of samples) {
		if (usable(s) && s.hour.startsWith(month)) buckets[localHour(s.hour)]?.push(s.value);
	}
	return buckets.map((b) => (b.length ? mean(b) : null));
}

/** Longest streak of consecutive days over the WHO guideline. A day without data ends it. */
export function longestRun(calendar: { d: string; v: number | null }[]): { days: number; end: string } {
	let best = { days: 0, end: '' };
	let days = 0;
	for (const { d, v } of calendar) {
		days = v !== null && v > WHO_PM25_DAY ? days + 1 : 0;
		if (days > best.days) best = { days, end: d };
	}
	return best;
}

export type Level = 0 | 1 | 2 | 3;
export const LEVELS = ['Muy alto', 'Alto', 'Medio', 'Bajo'] as const;

/** Steps: WHO guideline (15) and its interim targets 4 (25) and 3 (37.5). 0 is the worst. */
export function level(pm25: number): Level {
	if (pm25 > 37.5) return 0;
	if (pm25 > 25) return 1;
	if (pm25 > WHO_PM25_DAY) return 2;
	return 3;
}

/** NO2 annual limit in force today: Royal Decree 102/2011, annex I */
export const NO2_YEAR_NOW = 40;
/** Annual limits from 2030, and the NO2 daily one: Directive (EU) 2024/2881, annex I */
export const EU2030_YEAR = { pm10: 20, pm25: 10, no2: 20, no2Day: 50 } as const;

export function annualMean(samples: Sample[], year: number): number | null {
	const hours = new Map(samples.filter((s) => usable(s) && s.hour.startsWith(`${year}-`)).map((s) => [s.hour, s.value]));
	return hours.size ? mean([...hours.values()]) : null;
}
