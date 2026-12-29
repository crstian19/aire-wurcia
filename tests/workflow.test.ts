import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const yml = readFileSync('.github/workflows/update.yml', 'utf8');

test('a public repository never runs on our own machines', () => {
	const runners = [...yml.matchAll(/runs-on: (.+)/g)].map((m) => m[1]);
	expect(runners.length).toBeGreaterThan(0);
	for (const r of runners) expect(r).toMatch(/^ubuntu-\d\d\.\d\d$/);
});

test('code from a fork never sees the secrets', () => {
	expect(yml).not.toContain('pull_request_target');
	const steps = yml.split(/\n {6}- /).filter((s) => s.includes('secrets.'));
	expect(steps.length).toBe(3);
	for (const s of steps) expect(s).toMatch(/if: .*(refs\/heads\/main|== 'schedule'|!= 'pull_request')/);
});
