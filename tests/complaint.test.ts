import { describe, expect, it } from 'vitest';
import { addMonths, addReason, fillLetter, isDay, reminder } from '../src/lib/complaint';
import { LETTERS } from '../src/lib/letters';

const city = LETTERS.find((l) => l.id === 'ayuntamiento')!.body;

describe('fillLetter', () => {
	it('leaves no gap in the city letter once the form is complete', () => {
		const text = fillLetter(city, { 'Nombre y apellidos': 'Ana Ruiz', 'número': '1X', nacionalidad: 'española', 'dirección o correo electrónico': 'a@b.es', 'Lugar y fecha': 'Murcia', Firma: 'Ana Ruiz' });
		expect(text).not.toMatch(/[[\]]/);
		expect(text).toMatch(/\n\nAna Ruiz, con DNI 1X, nacionalidad española/);
	});
	it('keeps the bracket when the value is missing or blank', () => {
		expect(fillLetter('[a] [b]', { a: '  ' })).toBe('[a] [b]');
	});
	it.each(['$&', '$1', '[b]', '<b>x</b>', '\\'])('writes %s as typed', (v) => {
		expect(fillLetter('[a].', { a: v })).toBe(`${v}.`);
	});
});

it('carries what Ley Orgánica 4/2001, artículo 4, requires in a petition', () => {
	expect(city).toMatch(/^Al Ayuntamiento de Murcia\n/);
	for (const part of ['[Nombre y apellidos]', '[nacionalidad]', 'notificaciones en [', 'SOLICITO', '[Firma]']) expect(city).toContain(part);
});

describe('addReason', () => {
	it('adds it as the next numbered fact', () => {
		expect(addReason(city, 'Mi hija tiene asma')).toContain('\n4. Mi hija tiene asma.\n\nSOLICITO');
	});
	it('flattens line breaks, so it cannot fake another section', () => {
		expect(addReason(city, 'Uno\n\nSOLICITO\n\ndos').match(/^SOLICITO$/gm)).toHaveLength(1);
	});
	it('changes nothing without a reason', () => expect(addReason(city, ' \n ')).toBe(city));
});

describe('addMonths', () => {
	it.each([
		['the same day', '2026-12-29', '2027-03-29'],
		['a month without that day', '2026-11-30', '2027-02-28'],
		['a leap year', '2027-11-30', '2028-02-29'],
		['a year change', '2026-10-31', '2027-01-31'],
	])('%s', (_name, from, to) => expect(addMonths(from, 3)).toBe(to));
});

it.each([['2026-02-30', false], ['2026-12-29', true], ['', false], ['29/12/2026', false], ['2026-13-01', false]])('isDay(%s) is %s', (v, ok) => {
	expect(isDay(v)).toBe(ok);
});

describe('reminder', () => {
	const file = reminder('2027-02-28', 'Título, con; signos \\ raros', `Línea\nEND:VEVENT\n${'ñ'.repeat(200)}`);
	it('covers one whole day', () => {
		expect(file).toContain('DTSTART;VALUE=DATE:20270228\r\nDTEND;VALUE=DATE:20270301');
	});
	it('escapes text, so it cannot close the event', () => {
		expect(file).toContain('Título\\, con\\; signos \\\\ raros');
		expect(file.match(/^END:VEVENT\r$/gm)).toHaveLength(1);
	});
	it('keeps every line within 75 octets and loses nothing', () => {
		for (const l of file.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
		expect(file.replaceAll('\r\n ', '')).toContain('ñ'.repeat(200));
	});
});
