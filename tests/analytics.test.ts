import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ANALYTICS, buildHeaders } from '../src/lib/headers';

const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');

it('lets the pages talk to our Umami and to nobody else', () => {
	const csp = buildHeaders([]);
	expect(csp).toContain(`script-src 'self' ${ANALYTICS};`);
	expect(csp).toContain(`connect-src 'self' ${ANALYTICS};`);
});
it('uses the public address: the admin one only answers inside the private network', () => expect(ANALYTICS).toBe('https://umami.crstian.me'));
it('only counts visits to the real site', () => expect(read('layouts/Layout.astro')).toContain('data-domains="aire.wurcia.com"'));
it('keeps the complaint and its printed copy out of session replays', () => {
	expect(read('components/Complaint.astro')).toMatch(/<div class="complaint rr-block" id="queja"/);
	expect(read('scripts/complaint.ts')).toContain("sheet.className = 'rr-block'");
});
