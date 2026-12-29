export type Theme = 'dark' | 'light';

/** Theme on arrival: the one the visitor chose, or the one of their system. */
export const startTheme = (chosen: string | null | undefined, systemDark: boolean): Theme =>
	chosen === 'dark' || chosen === 'light' ? chosen : systemDark ? 'dark' : 'light';

export const themeLabel = (theme: Theme) => (theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
