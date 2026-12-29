import { expect, it } from 'vitest';
import { LETTERS } from '../src/lib/letters';
import { buildEurope, buildNorms, reviewReminder, roadmapDeadline } from '../src/lib/norms';

const today = '2026-12-29';
const find = (title: string) => buildNorms({ no2Over: [] }, today).find((n) => n.title === title);

it('drops the measured NO2 rule when the data does not show it', () => {
	expect(find('Dióxido de nitrógeno (NO₂)')).toBeUndefined();
	expect(buildNorms({ no2Over: [{ year: 2015, mean: 43.2 }] }, today).some((n) => n.fact.includes('2015**, con 43 µg/m³'))).toBe(true);
});
it('counts the low-emission zone delay from 1 January 2023', () => {
	expect(buildNorms({ no2Over: [] }, '2023-01-11')[0]?.fact).toMatch(/^\*\*10 días/);
});
it('only the overdue legal duty is called broken', () => {
	expect(buildNorms({ no2Over: [] }, today).filter((n) => n.kind === 'broken').map((n) => n.title)).toEqual(['Zona de bajas emisiones']);
});
it('says PM10 complies once the official dust discount is applied', () => {
	expect(find('Partículas PM10')).toMatchObject({ kind: 'reported', status: 'Cumple de milagro' });
});
it('asks for a roadmap only when a 2030 value is exceeded, within two calendar years', () => {
	expect(roadmapDeadline(2026)).toBe('2028-12-31');
	const has = (failed: number) => buildEurope(2026, failed, 6).next.some((r) => r.title.includes('hoja de ruta'));
	expect([has(0), has(1)]).toEqual([false, true]);
});
it('letters keep personal data as placeholders', () => {
	for (const l of LETTERS) {
		expect(l.body).toContain('[Nombre y apellidos]');
		expect(l.body).not.toMatch(/\d{8}[A-Z]|@/);
	}
});
it('reminds about the legal review every 30 days, not every day', () => {
	expect(['2026-12-29', '2027-01-27', '2027-01-28', '2027-01-29', '2027-02-27'].map((d) => reviewReminder(d, '2026-12-29') !== '')).toEqual([false, false, true, false, true]);
});
