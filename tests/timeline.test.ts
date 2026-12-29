import { describe, expect, it } from 'vitest';
import { buildNorms, CHECKED, zoneDelay } from '../src/lib/norms';
import { buildTimeline } from '../src/lib/timeline';

const today = '2026-12-29';
const events = buildTimeline(today);
const on = (date: string) => events.find((e) => e.date === date);

describe('ZBE timeline', () => {
	it('is in date order and ends today', () => {
		const dates = events.map((e) => e.date);
		expect(dates).toEqual([...dates].sort());
		expect(dates.at(-1)).toBe(today);
	});

	it.each(events)('$title has a date, a text and an https source', (e) => {
		expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(e.body.length).toBeGreaterThan(20);
		expect(e.source).not.toBe('');
		expect(new URL(e.href).protocol).toBe('https:');
	});

	it('cites the same law and Defensor pages as the list of broken rules', () => {
		const [law, defensor] = buildNorms({ no2Over: [] }, today);
		expect(on('2023-01-01')?.href).toBe(law?.href);
		expect(on('2024-12-03')?.href).toBe(defensor?.href);
	});

	it('does not say the European money was only for the low-emission zone', () => {
		expect(on('2022-05-20')?.body).toMatch(/20\.673\.135 €\*\* para transporte urbano sostenible y digitalización\. No son solo para la zona/);
	});

	it.each(['2026-12-29', '2027-03-01'])('counts the delay up to %s without moving the date of the check', (day) => {
		const last = buildTimeline(day).at(-1);
		expect(last?.body).toContain(`${zoneDelay(day).toLocaleString('es-ES')} días`);
		expect(last?.body).toContain('29 dic 2026');
		expect(CHECKED).toBe('2026-12-29');
	});
});
