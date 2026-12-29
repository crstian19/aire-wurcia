import { describe, expect, it } from 'vitest';
import { startTheme, themeLabel } from '../src/lib/theme';

describe('startTheme', () => {
	it.each([
		['a saved choice wins over the system', 'light', true, 'light'],
		['a saved dark wins over a light system', 'dark', false, 'dark'],
		['no choice follows a light system', undefined, false, 'light'],
		['no choice follows a dark system', null, true, 'dark'],
		['an unknown value counts as no choice', 'sepia', false, 'light'],
	])('%s', (_name, chosen, systemDark, expected) => {
		expect(startTheme(chosen, systemDark)).toBe(expected);
	});
});

it('names the theme the key switches to, in Spanish', () => {
	expect(themeLabel('dark')).toBe('Cambiar a tema claro');
	expect(themeLabel('light')).toBe('Cambiar a tema oscuro');
});
