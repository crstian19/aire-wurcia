import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { shareLinks, shareText } from '../src/lib/share';

const url = 'https://aire.wurcia.com/', text = 'Aire & «polvo» al 100 % #1 + más';
it('carries the whole text and the address to each network', () => {
	const got = Object.fromEntries(shareLinks(url, text).map((l) => [l.id, new URL(l.href)]));
	expect(got['x']?.searchParams.get('text')).toBe(text);
	expect(got['x']?.searchParams.get('url')).toBe(url);
	expect(got['facebook']?.searchParams.get('u')).toBe(url);
	expect(got['whatsapp']?.searchParams.get('text')).toBe(`${text} ${url}`);
	expect(got['telegram']?.searchParams.get('url')).toBe(url);
	expect(shareLinks(url, text).some((l) => l.href.includes('+'))).toBe(false); // some apps show it as a plus sign
});
it('fits in a post', () => {
	expect(`${shareText(2026, 117)} ${url}`.length).toBeLessThan(280);
});
it('has the preview picture', () => {
	expect(existsSync('public/og.png')).toBe(true);
});
