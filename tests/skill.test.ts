import { expect, it } from 'vitest';
import { FILING } from '../src/lib/filing';
import { LETTERS } from '../src/lib/letters';
import { buildSkill } from '../src/lib/skill';

const skill = buildSkill('https://example.org');

it('has the frontmatter agents need to load it', () => {
	const [, head] = skill.split('---\n');
	expect(head).toMatch(/^name: [a-z-]{1,64}\ndescription: .{1,1024}\n$/);
});
it('carries every letter exactly as the page shows it', () => {
	for (const l of LETTERS) expect(skill).toContain(l.body);
});
it('keeps the person in control of signing and sending', () => {
	expect(skill).toContain('Nunca firmes ni pulses enviar');
	expect(skill).toContain('para antes del botón de firmar o enviar');
});
it('says whether deadlines count working days', () => {
	expect(skill).toContain('Los plazos en días son hábiles');
});
it('gives every filing link and phone the page gives', () => {
	for (const value of Object.values(FILING)) expect(skill).toContain(value);
});
it('does not call a complaint filed before it has a registry number', () => {
	expect(skill).toContain('No está presentado hasta que aparece la pantalla con el número de registro');
});
