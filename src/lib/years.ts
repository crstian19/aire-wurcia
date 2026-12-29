import { longestRun } from './air';
import { addDays } from './calendar';

export interface YearData { year: number; values: (number | null)[]; measured: number; over: number; whole: boolean }
export interface DatedValue { d: string; v: number | null }

export const daysInYear = (year: number) => Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000);
export const dated = ({ year, values }: Pick<YearData, 'year' | 'values'>): DatedValue[] => values.map((v, i) => ({ d: addDays(`${year}-01-01`, i), v }));

/** The worst day and the longest streak. On 1 January there is nothing measured yet: `worst` is null. */
export function yearFacts(y: YearData): { run: { days: number; end: string }; worst: { d: string; v: number } | null } {
	const days = dated(y);
	let worst: { d: string; v: number } | null = null;
	for (const { d, v } of days) if (v !== null && v > (worst?.v ?? 0)) worst = { d, v };
	return { run: longestRun(days), worst };
}

/**
 * Days that fall on the lungs. A whole year shows itself; a year that has just begun
 * would be a few grains, so it shows its last 12 months.
 */
export function lungDays(years: YearData[], year: number): { days: DatedValue[]; span: string } {
	const own = years.find((y) => y.year === year);
	const before = years.find((y) => y.year === year - 1);
	if (!own) return { days: [], span: '' };
	if (own.whole || !before) return { days: dated(own), span: `en ${year}` };
	return { days: [...dated(before), ...dated(own)].slice(-365), span: 'en los últimos 12 meses' };
}
