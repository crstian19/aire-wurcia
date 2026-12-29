const TZ = 'Europe/Madrid';
const asDate = (d: string) => new Date(`${d}T12:00:00Z`);
export const num = (v: number, digits = 0) => v.toLocaleString('es-ES', { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const shortDate = (d: string) =>
	asDate(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
export const dayMonth = (d: string) =>
	asDate(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: TZ });

/** Turns `**text**` into <strong>, escaping everything else. */
export const bold = (text: string) => text
	.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
	.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

export const yearLabel = (city: string, over: number | string, measured: number | string) =>
	`${city}: ${over} días de ${measured} por encima de la guía de la OMS`;

export const whereText = (city: string, measured: number | string, mean: string) =>
	`${city}, ${measured} días medidos, ${mean} µg/m³ de media`;
