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

test('the update has three chances a day, hours apart and never on the hour', () => {
	const crons = [...yml.matchAll(/- cron: '(\d+) (\d+) \* \* \*'/g)].map((m) => ({ minute: Number(m[1]), hour: Number(m[2]) }));
	expect(crons.length).toBe(3);
	for (const { minute } of crons) expect(minute % 15).not.toBe(0);
	const hours = crons.map((c) => c.hour);
	const gaps = hours.slice(1).map((h, i) => h - hours[i]!);
	expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4);
});

test('a failed update does not claim that the whole day was lost', () => {
	expect(yml).toContain('Ha fallado una actualización de aire.wurcia.');
	expect(yml).not.toContain('no se ha actualizado hoy');
});
