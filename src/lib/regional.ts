import { localHour, type Sample } from './air';

const HOUR = 3_600_000;

/**
 * One day of the regional network's own site, as samples on the station clock.
 * It labels each hour by its end in Murcia's local time, while the EEA uses the start in UTC+1.
 */
export function parseRegional(text: string, field: 'PM25' | 'PM10' | 'NO2'): Sample[] {
	const out: Sample[] = [];
	for (const [row] of text.matchAll(/\{[^}]*\}/g)) {
		const at = row.match(/fecha:'(\d\d)\/(\d\d)\/(\d{4}) (\d\d):/);
		const raw = row.match(new RegExp(`[,{]${field}:'(-?\\d+(?:,\\d+)?)'`))?.[1];
		if (!at || raw === undefined) continue;
		const label = Number(at[4]);
		const end = Date.parse(`${at[3]}-${at[2]}-${at[1]}T${at[4]}:00:00Z`);
		const hour = [1, 2].map((lag) => new Date(end - lag * HOUR).toISOString().slice(0, 13)).find((h) => (localHour(h) + 1) % 24 === label);
		if (hour) out.push({ hour, value: Number(raw.replace(',', '.')), valid: true });
	}
	return out;
}

/** Adds regional hours only where the main source has no usable value. */
export function fillGaps(main: Sample[], extra: Sample[]): Sample[] {
	const have = new Set(main.filter((s) => s.valid && Number.isFinite(s.value) && s.value >= 0).map((s) => s.hour));
	return [...main, ...extra.filter((s) => !have.has(s.hour))];
}
