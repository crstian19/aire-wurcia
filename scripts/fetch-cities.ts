/** Builds src/data/cities.json: Murcia against every Spanish city of 300,000 to 750,000 people, last validated year. */
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet';
import { dailyMeans, type Sample } from '../src/lib/air';
import { closestCity, rankCities, type StationYear } from '../src/lib/cities';

const EEA = 'https://eeadmz1-downloads-api-appservice.azurewebsites.net/ParquetFile/urls';
const YEAR = 2025;
const CACHE = `.cache/cities-${YEAR}`;
/** INE code and people on 1 January 2026, https://www.ine.es/jaxiT3/Tabla.htm?t=29005 */
const CITIES: Record<string, [string, number]> = {
	'50297': ['Zaragoza', 702_435], '41091': ['Sevilla', 700_722], '29067': ['Málaga', 603_715], '30030': ['Murcia', 486_453],
	'07040': ['Palma', 437_705], '35016': ['Las Palmas', 384_340], '03014': ['Alicante', 372_249], '48020': ['Bilbao', 354_095],
	'14021': ['Córdoba', 323_770], '47186': ['Valladolid', 305_388],
};
const code = (url: string) => url.match(/\/SP_(\d{5})\d+_/)?.[1] ?? '';

async function get(url: string, init?: RequestInit): Promise<Response> {
	const r = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });
	if (!r.ok) throw new Error(`${r.status} ${url}`);
	return r;
}

await mkdir(CACHE, { recursive: true });
const list = await get(EEA, {
	method: 'POST', headers: { 'content-type': 'application/json' },
	body: JSON.stringify({ countries: ['ES'], cities: [], pollutants: ['PM2.5'], dataset: 2, source: 'API' }),
});
const urls = (await list.text()).split(/\r?\n/).filter((u) => code(u) in CITIES);
const stations = await Promise.all(urls.map(async (url): Promise<StationYear> => {
	const file = url.split('/').pop() as string, path = `${CACHE}/${file}`;
	if (!(await Bun.file(path).exists())) {
		await Bun.write(`${path}.tmp`, await (await get(url)).arrayBuffer());
		await rename(`${path}.tmp`, path);
	}
	const rows = (await parquetReadObjects({ file: await asyncBufferFromFile(path), columns: ['Start', 'Value', 'Validity', 'AggType'] }))
		.map((r) => ({ hour: (r['Start'] as Date).toISOString().slice(0, 13), value: r['Value'] === null ? Number.NaN : Number(r['Value']), valid: Number(r['Validity']) > 0, type: r['AggType'] }))
		.filter((r) => r.hour.startsWith(`${YEAR}-`));
	const hourly: Sample[] = rows.filter((r) => r.type === 'hour');
	// Some stations weigh one filter a day instead of measuring every hour.
	const means = hourly.length ? dailyMeans(hourly)
		: new Map(rows.filter((r) => r.type === 'day' && r.valid && r.value >= 0).map((r) => [r.hour.slice(0, 10), r.value]));
	const days = [...means].map(([d, v]): [string, number] => [d, Math.round(v * 100) / 100]).sort(([a], [b]) => a.localeCompare(b));
	return { city: CITIES[code(url)]?.[0] as string, id: file.replace(/^SP_|\.parquet$/g, ''), days };
}));

const population = Object.fromEntries(Object.values(CITIES));
const ranking = rankCities(stations);
/** One value per day of the year, 1 January first; null without enough data. */
const calendar = (id: string) => {
	const days = new Map(stations.find((s) => s.id === id)?.days);
	const out: (number | null)[] = [];
	for (let t = Date.UTC(YEAR, 0, 1); t < Date.UTC(YEAR + 1, 0, 1); t += 86_400_000) out.push(days.get(new Date(t).toISOString().slice(0, 10)) ?? null);
	return out;
};
const missing = Object.keys(population).filter((c) => !ranking.some((r) => r.city === c));
/** Murcia's other station, to show that the worst one is not a freak spot. */
const other = rankCities(stations.filter((s) => s.id.startsWith('30030015')))[0];
const out = { year: YEAR, population, ranking, missing, other, home: 'Murcia', peer: closestCity('Murcia', population), calendars: Object.fromEntries(ranking.map((r) => [r.city, calendar(r.id)])) };
if (!ranking.some((r) => r.city === out.peer)) throw new Error(`${out.peer} has no station with enough days in ${YEAR}`);
await writeFile('src/data/cities.json', `${JSON.stringify(out)}\n`);
console.table(ranking);
console.log('peer', out.peer, 'missing', missing);
