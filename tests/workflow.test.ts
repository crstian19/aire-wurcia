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
	const jobs = yml.slice(yml.indexOf('\njobs:')).split(/\n(?= {2}[a-z-]+:\n)/).filter((j) => j.includes('secrets.'));
	expect(jobs.length).toBe(2);
	for (const j of jobs) expect(j).toMatch(/\n {4}if: .*(refs\/heads\/main|!= 'pull_request')/);
});
