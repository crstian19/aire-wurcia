/** Turns hourly samples into everything the site shows. No network and no clock: a test can ask for any day. */
import {
	annualMean, countYear, DUST_DAY, EU2030, EU2030_YEAR, exceeds, hourlyProfile, mergeDaily, MIN_YEAR_DAYS, NO2_YEAR_NOW, type Sample, trailingMean, WHO_PM25_DAY,
} from './air';
import { addDays } from './calendar';

export type Pollutant = 'pm25' | 'pm10' | 'no2';
/** Hours by `${station}:${pollutant}` */
export type Series = Map<string, Sample[]>;
export interface Station { id: string; name: string; town: string }
export interface Input {
	verified: Series; recent: Series;
	/** Daily means of the CAMS model */
	dust: Map<string, number>; model: Map<string, number>;
	/** Station clock, YYYY-MM-DDTHH */
	lastHour: string;
	/** The first one is the reference */
	stations: Station[];
	/** Days of the reference station that only the regional network had */
	regionalDays: { d: string }[];
}

/** The reader can go back to this year. */
export const FIRST_YEAR = 2025;
/** Fewer days than this say nothing about the hours of a whole month. */
const MIN_MONTH_DAYS = 7;

/** Two decimals: with one, a day of 15.04 would look like it met the guideline of 15. */
const round = (v: number | null | undefined) => (v == null ? null : Math.round(v * 100) / 100);
/** Last year with more than its first hours: the verified file ends at 00:00 on 1 January. */
export const lastYear = (samples: Sample[]) => Number(samples.filter((s) => s.hour.slice(5) !== '01-01T00').reduce((m, s) => (s.hour > m ? s.hour : m), '0').slice(0, 4));
const inYear = (d: string, year: number) => d.startsWith(`${year}-`);

export function buildReport({ verified, recent, dust, model, lastHour, stations, regionalDays }: Input) {
	const today = lastHour.slice(0, 10);
	const year = Number(today.slice(0, 4));
	const ref = stations[0]?.id ?? '';
	const hours = (id: string, p: Pollutant) => [...(recent.get(`${id}:${p}`) ?? []), ...(verified.get(`${id}:${p}`) ?? [])];
	const daily = (id: string, p: Pollutant) => mergeDaily(verified.get(`${id}:${p}`) ?? [], recent.get(`${id}:${p}`) ?? [], today);
	const pm25 = daily(ref, 'pm25'), pm10 = daily(ref, 'pm10'), no2 = daily(ref, 'no2');

	const overWho = (days: Map<string, number>, y: number) => [...days].filter(([d, v]) => inYear(d, y) && v > WHO_PM25_DAY).length;
	const measured = (y: number, days = pm25) => [...days.keys()].filter((d) => inYear(d, y)).length;
	/** A year with few days cannot be compared with a yearly limit, nor with another year. */
	const whole = (y: number, days = pm25) => measured(y, days) >= MIN_YEAR_DAYS;

	const years = Array.from({ length: Math.max(1, year - FIRST_YEAR + 1) }, (_, i) => year - i).map((y) => {
		const values: (number | null)[] = [];
		for (let d = `${y}-01-01`; inYear(d, y) && d < today; d = addDays(d, 1)) values.push(round(pm25.get(d)));
		return {
			year: y, values, measured: measured(y), over: overWho(pm25, y), whole: whole(y),
			before: whole(y - 1) ? { year: y - 1, over: overWho(pm25, y - 1) } : null,
			others: stations.slice(1).map((s) => { const days = daily(s.id, 'pm25'); return { id: s.id, measured: measured(y, days), over: overWho(days, y) }; }),
		};
	});

	// Yearly limits need a whole year: in January they still speak of the last one.
	const annualYear = whole(year) ? year : year - 1;
	const firstPm10 = Number([...pm10.keys()][0]?.slice(0, 4) ?? year);
	const no2Hours = hours(ref, 'no2');
	const firstNo2 = Number(no2Hours.reduce((m, s) => (s.hour < m ? s.hour : m), `${year}`).slice(0, 4));
	const no2Over = Array.from({ length: year - firstNo2 + 1 }, (_, i) => firstNo2 + i)
		.filter((y) => y < year || whole(y, no2))
		.map((y) => ({ year: y, mean: round(annualMean(no2Hours, y)) }))
		.filter((y) => exceeds(y.mean ?? 0, NO2_YEAR_NOW));

	const profile = (month: string) => {
		const days = (y: number) => [...pm25.keys()].filter((d) => d.startsWith(`${y}-${month}`)).length;
		const y = days(year) >= MIN_MONTH_DAYS ? year : year - 1;
		return { month: `${y}-${month}`, values: hourlyProfile(hours(ref, 'pm25'), `${y}-${month}`).map(round) };
	};
	const verifiedUntil = lastYear(verified.get(`${ref}:pm25`) ?? []);

	return {
		lastHour, year, annualYear, verifiedUntil, years,
		stations: stations.map(({ id, name, town }) => {
			const now = (p: Pollutant) => round(trailingMean(recent.get(`${id}:${p}`) ?? [], lastHour));
			return { id, name, town, pm25: now('pm25'), pm10: now('pm10'), no2: now('no2') };
		}),
		pm10Years: Array.from({ length: year - firstPm10 + 1 }, (_, i) => countYear(firstPm10 + i, pm10, EU2030.pm10, dust)),
		pm25Year: countYear(annualYear, pm25, EU2030.pm25, dust),
		law: {
			no2Over,
			year: {
				pm25: round(annualMean(hours(ref, 'pm25'), annualYear)), pm10: round(annualMean(hours(ref, 'pm10'), annualYear)), no2: round(annualMean(no2Hours, annualYear)),
				no2Days: [...no2].filter(([d, v]) => inYear(d, annualYear) && exceeds(v, EU2030_YEAR.no2Day)).length,
			},
		},
		regionalDays: regionalDays.filter(({ d }) => inYear(d, annualYear)).length,
		profiles: { winter: profile('12'), summer: profile('07') },
		modelVsStation: Array.from({ length: 30 }, (_, i) => addDays(today, i - 30)).map((d) => ({ d, station: round(pm25.get(d)), model: round(model.get(d)) })),
		/** Days over the WHO guideline, newest first */
		days: stations.flatMap(({ id }) => {
			const b = daily(id, 'pm10');
			return [...daily(id, 'pm25')].filter(([d, v]) => v > WHO_PM25_DAY && Number(d.slice(0, 4)) >= FIRST_YEAR)
				.map(([d, v]) => ({ d, s: id, pm25: round(v) as number, pm10: round(b.get(d)), dust: dust.has(d) ? (dust.get(d) as number) >= DUST_DAY : null }));
		}).sort((a, b) => b.d.localeCompare(a.d) || b.pm25 - a.pm25),
	};
}
export type Report = ReturnType<typeof buildReport>;

const HOUR = 3_600_000;
/** Longest silence accepted from the sources before the site stops being updated. */
const MAX_AGE_HOURS = 48;
/** Days a year may lose when provisional data is corrected. */
const MAX_LOST_DAYS = 5;

/** What is compared of an older report. One written by an older version may lack the optional parts. */
export interface Previous {
	lastHour: string;
	years: { year: number; measured: number; others?: { id: string; measured?: number }[] }[];
	pm10Years?: { year: number; validDays: number }[];
}
export const isPrevious = (x: unknown): x is Previous => {
	const r = x as Previous | null;
	return typeof r?.lastHour === 'string' && Array.isArray(r.years) && r.years.every((y) => typeof y?.year === 'number' && typeof y.measured === 'number');
};

/** Why this report must not replace the previous one. Empty when it can. */
export function reportProblems(next: Report, previous: Previous | null, now: number): string[] {
	const out: string[] = [];
	const age = (now - (Date.parse(`${next.lastHour}:00:00Z`) - HOUR)) / HOUR;
	if (age > MAX_AGE_HOURS) out.push(`the last measurement is ${Math.round(age)} hours old`);
	if (age < 0) out.push(`the last measurement is in the future: ${next.lastHour}`);
	if (next.stations[0]?.pm25 == null) out.push('the reference station has no fine particles in the last 24 hours');
	if (previous && next.lastHour < previous.lastHour) out.push(`older than the current data: ${next.lastHour} < ${previous.lastHour}`);
	// The page would print a missing mean as zero, that is, as perfect air.
	for (const [name, mean] of Object.entries(next.law.year)) if (mean === null) out.push(`no ${name} mean for ${next.annualYear}`);
	const lost = (what: string, before: number | undefined, now = 0) => {
		if (before !== undefined && before - now > MAX_LOST_DAYS) out.push(`${what} went from ${before} to ${now} measured days`);
	};
	for (const old of previous?.years ?? []) {
		const found = next.years.find((y) => y.year === old.year);
		lost(`${old.year}`, old.measured, found?.measured);
		for (const o of old.others ?? []) lost(`${old.year}, station ${o.id},`, o.measured, found?.others.find((s) => s.id === o.id)?.measured);
	}
	for (const old of previous?.pm10Years ?? []) lost(`PM10 in ${old.year}`, old.validDays, next.pm10Years.find((y) => y.year === old.year)?.validDays);
	return out;
}
