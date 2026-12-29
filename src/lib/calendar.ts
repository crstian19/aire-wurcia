import { level } from './air';

const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
/** Row of a day, 0 for Monday. */
export const weekday = (day: string) => (new Date(at(day)).getUTCDay() + 6) % 7;
export const addDays = (day: string, n: number) => new Date(at(day) + n * 86_400_000).toISOString().slice(0, 10);

/** Class of a day's dot: the site's own levels, so no day under the WHO guideline is ever red, and no data is never clean air. */
export const dotClass = (v: number | null) => (v === null ? 'none' : (['worst', 'high', 'mid', ''] as const)[level(v)]);

/** Week columns, Monday first, and the column where each month's 1st falls. */
export function monthColumns(start: string, length: number): { weeks: number; months: { label: string; column: number }[] } {
	const offset = weekday(start);
	const months = [];
	for (let i = 0; i < length; i++) {
		const d = addDays(start, i);
		if (d.endsWith('-01')) months.push({ label: new Date(at(d)).toLocaleDateString('es', { month: 'short', timeZone: 'UTC' }), column: Math.floor((offset + i) / 7) });
	}
	return { weeks: Math.ceil((offset + length) / 7), months };
}
