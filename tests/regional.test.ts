import { expect, it } from 'vitest';
import { fillGaps, parseRegional } from '../src/lib/regional';

const row = (at: string, pm25: string) => `{fecha:'${at}',O3:'1,0',PM10:'99,00',PM25:'${pm25}',C6H6:'---'}`;

it('turns the local end-of-hour label into the UTC+1 start, winter and summer', () => {
	expect(parseRegional(`[${row('27/12/2026 02:00', '69,95')}]`, 'PM25')).toEqual([{ hour: '2026-12-27T01', value: 69.95, valid: true }]);
	expect(parseRegional(`[${row('15/07/2026 02:00', '12,00')}]`, 'PM25')[0]?.hour).toBe('2026-07-15T00');
	expect(parseRegional(`[${row('27/12/2026 00:00', '5,00')}]`, 'PM25')[0]?.hour).toBe('2026-12-26T23');
});
it('skips hours the network marks as missing', () => {
	expect(parseRegional(`[${row('27/12/2026 02:00', '---')}]`, 'PM25')).toEqual([]);
});
it('never replaces a usable value, only gaps and invalid hours', () => {
	const main = [{ hour: 'a', value: 10, valid: true }, { hour: 'b', value: -999, valid: false }];
	const extra = ['a', 'b', 'c'].map((hour) => ({ hour, value: 50, valid: true }));
	expect(fillGaps(main, extra).filter((s) => s.valid).map((s) => [s.hour, s.value])).toEqual([['a', 10], ['b', 50], ['c', 50]]);
});
