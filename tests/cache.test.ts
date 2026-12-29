import { expect, it } from 'vitest';
import { dayCloses, isFinal, verifiedCloses, yearCloses } from '../src/lib/cache';

const at = (d: string) => Date.parse(d);
it('does not reuse a year downloaded before it ended, however old the file is', () => {
	expect([isFinal(at('2026-12-29'), yearCloses(2026)), isFinal(at('2027-01-20'), yearCloses(2026))]).toEqual([false, true]);
});
it('does not reuse a regional day downloaded that same day', () => {
	expect([isFinal(at('2026-12-29'), dayCloses('2026-12-29')), isFinal(at('2027-01-07'), dayCloses('2026-12-29'))]).toEqual([false, true]);
});
it('looks for newly verified years every 30 days', () => {
	const now = at('2027-03-01');
	expect([isFinal(at('2027-02-20'), verifiedCloses(now)), isFinal(at('2027-01-01'), verifiedCloses(now))]).toEqual([true, false]);
});
