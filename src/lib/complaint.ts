/** Everything the guided complaint computes. It runs in the reader's browser: nothing is sent or stored. */

/** Fills the [brackets] of a letter. A bracket without a value stays, so the gap is visible. */
export const fillLetter = (body: string, values: Record<string, string | undefined>): string =>
	body.replace(/\[([^\]]+)\]/g, (gap, name: string) => values[name]?.trim() || gap);

/** Adds the reader's own reason as the last numbered fact, just before SOLICITO. */
export function addReason(body: string, reason: string): string {
	const text = reason.trim().replace(/\s+/g, ' ');
	const end = body.indexOf('\n\nSOLICITO');
	if (!text || end < 0) return body;
	const facts = body.slice(0, end).match(/^\d+\. /gm)?.length ?? 0;
	return `${body.slice(0, end)}\n${facts + 1}. ${text}${/[.!?]$/.test(text) ? '' : '.'}${body.slice(end)}`;
}

/** Same day `months` later, or the last day of that month when it has no such day (Ley 39/2015, artículo 30.4). */
export function addMonths(iso: string, months: number): string {
	const [y = 0, m = 1, d = 1] = iso.split('-').map(Number);
	const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
	return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

/** A real calendar day written as YYYY-MM-DD. */
export function isDay(iso: string): boolean {
	const at = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00Z`) : null;
	return at !== null && !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === iso;
}

export const longDate = (iso: string) =>
	new Date(`${iso}T00:00Z`).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const escapeText = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** RFC 5545 allows 75 octets per line; the rest goes on lines that start with a space. */
function fold(line: string): string {
	const size = (s: string) => new TextEncoder().encode(s).length;
	const out: string[] = [];
	let part = '';
	for (const c of line) {
		if (size(part + c) > 75) { out.push(part); part = ' '; }
		part += c;
	}
	return [...out, part].join('\r\n');
}

/** An all-day reminder any calendar app can open. */
export function reminder(day: string, title: string, notes: string): string {
	const compact = (iso: string) => iso.replaceAll('-', '');
	const next = new Date(Date.parse(`${day}T00:00Z`) + 86_400_000).toISOString().slice(0, 10);
	return [
		'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//aire.wurcia.com//Queja//ES', 'BEGIN:VEVENT',
		`UID:queja-${compact(day)}@aire.wurcia.com`, `DTSTAMP:${compact(day)}T000000Z`,
		`DTSTART;VALUE=DATE:${compact(day)}`, `DTEND;VALUE=DATE:${compact(next)}`,
		`SUMMARY:${escapeText(title)}`, `DESCRIPTION:${escapeText(notes)}`,
		'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT9H', `DESCRIPTION:${escapeText(title)}`, 'END:VALARM',
		'END:VEVENT', 'END:VCALENDAR', '',
	].map(fold).join('\r\n');
}
