import { createHash } from 'node:crypto';

/** Our own Umami: the only other host the pages may load from or talk to. */
export const ANALYTICS = 'https://umami.crstian.me';

/** CSP source for every inline script of a page: they are ours, so each one is allowed by its hash. */
export function scriptHashes(html: string): string[] {
	const out = new Set<string>();
	for (const [, attrs = '', body = ''] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
		if (/\ssrc=/.test(attrs) || !body.trim()) continue;
		out.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`);
	}
	return [...out].sort();
}

/** Cloudflare Pages `_headers` file. Styles stay inline: the charts set their sizes in `style` attributes. */
export function buildHeaders(pages: string[]): string {
	const scripts = ["'self'", ANALYTICS, ...new Set(pages.flatMap(scriptHashes))].join(' ');
	const csp = [
		"default-src 'self'", `script-src ${scripts}`, `connect-src 'self' ${ANALYTICS}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self' data:",
		"object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
	].join('; ');
	return `/*\n  Content-Security-Policy: ${csp}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n`;
}
