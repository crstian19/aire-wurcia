/** Builds src/data/air.json from the EEA station files, the regional network for the hours the EEA lacks, and the CAMS model. */
import { mkdir, rename, stat, writeFile } from 'node:fs/promises';
import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet';
import { dailyMeans, type Sample } from '../src/lib/air';
import { fillGaps, parseRegional } from '../src/lib/regional';
import { dayCloses, isFinal, verifiedCloses, yearCloses } from '../src/lib/cache';
import { buildReport, isPrevious, lastYear, reportProblems, type Series } from '../src/lib/report';

const CACHE = '.cache';
const EEA = 'https://eeadmz1-downloads-api-appservice.azurewebsites.net/ParquetFile/urls';
const CAMS = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const REGION = 'https://sinqlair.carm.es/calidadaire/obtener_datos.aspx';
const STATIONS = [
	{ id: '30030007', name: 'San Basilio', region: 'San Basilio', town: 'Murcia' },
	{ id: '30030015', name: 'Ronda Sur', region: 'Ronda Sur', town: 'Murcia' },
	{ id: '30005002', name: 'Alcantarilla', region: 'Alcantarilla', town: 'Alcantarilla' },
	{ id: '30027002', name: 'Molina', region: 'Molina de Segura', town: 'Molina de Segura' },
];
const POLLUTANTS: Record<number, 'pm10' | 'pm25' | 'no2'> = { 5: 'pm10', 6001: 'pm25', 8: 'no2' };
const REGIONAL_FIELDS = { pm25: 'PM25', pm10: 'PM10', no2: 'NO2' } as const;
const FIRST_DUST_YEAR = 2018;
const VERIFIED = 2;
const UP_TO_DATE = 1;

async function get(url: string, init?: RequestInit): Promise<Response> {
	for (let attempt = 1; ; attempt++) {
		try {
			const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
			if (!r.ok) throw new Error(`${r.status} ${url}`);
			return r;
		} catch (e) {
			// A timeout does not say which source hung.
			console.warn(`attempt ${attempt} failed: ${new URL(url).host}: ${e instanceof Error ? e.message : e}`);
			if (attempt === 3) throw new Error(`${new URL(url).host} did not answer`, { cause: e });
			await new Promise((ok) => setTimeout(ok, attempt * 1500));
		}
	}
}

async function cached(name: string, url: string, closedAt: number): Promise<string> {
	const path = `${CACHE}/${name}`;
	const fetchedAt = await stat(path).then((s) => s.mtimeMs, () => null);
	if (fetchedAt === null || !isFinal(fetchedAt, closedAt)) {
		await Bun.write(`${path}.tmp`, await get(url).then((r) => r.arrayBuffer()));
		await rename(`${path}.tmp`, path);
	}
	return path;
}

async function stationFiles(dataset: number): Promise<string[]> {
	const r = await get(EEA, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ countries: ['ES'], cities: [], pollutants: ['PM10', 'PM2.5', 'NO2'], dataset, source: 'API' }),
	});
	const ids = STATIONS.map((s) => `/SP_${s.id}_`);
	return (await r.text()).split(/\r?\n/).filter((u) => ids.some((id) => u.includes(id)));
}

async function load(dataset: number): Promise<Series> {
	const out: Series = new Map();
	await Promise.all(
		(await stationFiles(dataset)).map(async (url) => {
			const file = url.split('/').pop() as string;
			const path = await cached(`${dataset}_${file}`, url, dataset === VERIFIED ? verifiedCloses(Date.now()) : Number.POSITIVE_INFINITY);
			const rows = await parquetReadObjects({
				file: await asyncBufferFromFile(path),
				columns: ['Pollutant', 'Start', 'Value', 'Validity', 'AggType'],
			});
			const samples: Sample[] = [];
			for (const r of rows) {
				if (r.AggType !== 'hour') continue;
				samples.push({
					hour: (r.Start as Date).toISOString().slice(0, 13),
					value: r.Value === null ? Number.NaN : Number(r.Value),
					valid: Number(r.Validity) > 0,
				});
			}
			const pollutant = POLLUTANTS[Number(rows[0]?.Pollutant)];
			if (!pollutant) return;
			const key = `${file.split('_')[1]}:${pollutant}`;
			out.set(key, [...(out.get(key) ?? []), ...samples]);
		}),
	);
	return out;
}

async function cams(year: number, end: string) {
	const url = `${CAMS}?latitude=37.99&longitude=-1.13&hourly=dust,pm2_5&start_date=${year}-01-01&end_date=${end}&timezone=Etc/GMT-1`;
	const json = await Bun.file(await cached(`cams_${year}.json`, url, yearCloses(year))).json();
	const pick = (k: string): Sample[] =>
		json.hourly.time.map((t: string, i: number) => ({
			hour: t.slice(0, 13), value: json.hourly[k][i] ?? Number.NaN, valid: json.hourly[k][i] !== null,
		}));
	return { dust: dailyMeans(pick('dust')), pm25: dailyMeans(pick('pm2_5')) };
}

async function regionalDay(station: string, day: string): Promise<string> {
	const q = new URLSearchParams({
		tipo: 'tablaDatosDiarios', estacion: station, estacionDatosDiarios: station,
		fechaDatosDiarios: day.split('-').reverse().join('/'), contaminantesDatosDiarios: 'todos', tipodatos: 'grid',
	});
	return Bun.file(await cached(`region_${station.replaceAll(' ', '-')}_${day}.txt`, `${REGION}?${q}`, dayCloses(day))).text();
}

const DAY = 86_400_000;
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

await mkdir(CACHE, { recursive: true });
await mkdir('src/data', { recursive: true });
const [verified, recent] = await Promise.all([load(VERIFIED), load(UP_TO_DATE)]);
const last = [...recent.values()].flatMap((s) => s.filter((x) => x.valid)).reduce((m, s) => (s.hour > m ? s.hour : m), '');
if (!last) throw new Error('No recent station data');
const today = last.slice(0, 10);
const year = Number(today.slice(0, 4));

// Every day the EEA has not verified yet. In January that still includes the whole of last year.
const elapsed: string[] = [];
const firstOpenYear = Math.min(year, lastYear(verified.get(`${STATIONS[0]?.id}:pm25`) ?? []) + 1);
for (let t = Date.UTC(firstOpenYear, 0, 1); t < Date.parse(today); t += DAY) elapsed.push(isoDay(t));

const filled = new Set<string>();
await Promise.all(STATIONS.map(async (s) => {
	const keys = (['pm25', 'pm10', 'no2'] as const).map((p) => ({ key: `${s.id}:${p}`, field: REGIONAL_FIELDS[p] }));
	const missing = new Set(keys.flatMap(({ key }) => {
		const have = dailyMeans(recent.get(key) ?? []);
		return elapsed.filter((d) => !have.has(d));
	}));
	// A regional day ends in the first hour of the next file, so both are needed.
	const files = [...new Set([...missing].flatMap((d) => [d, isoDay(Date.parse(d) + DAY)]))].sort();
	const texts: string[] = [];
	for (const d of files) texts.push(await regionalDay(s.region, d));
	for (const { key, field } of keys) {
		const before = dailyMeans(recent.get(key) ?? []);
		recent.set(key, fillGaps(recent.get(key) ?? [], texts.flatMap((t) => parseRegional(t, field)).filter((x) => missing.has(x.hour.slice(0, 10)))));
		for (const d of dailyMeans(recent.get(key) ?? []).keys()) if (!before.has(d)) filled.add(`${key}:${d}`);
	}
}));

const dust = new Map<string, number>();
const model = new Map<string, number>();
const years = Array.from({ length: year - FIRST_DUST_YEAR + 1 }, (_, i) => FIRST_DUST_YEAR + i);
for (const c of await Promise.all(years.map((y) => cams(y, y === year ? today : `${y}-12-31`)))) {
	for (const [d, v] of c.dust) dust.set(d, v);
	for (const [d, v] of c.pm25) model.set(d, v);
}

const REF = STATIONS[0]?.id as string;
const regionalDays = [...filled].filter((k) => k.startsWith(`${REF}:pm25:`)).map((k) => ({ d: k.slice(-10) }));
const report = buildReport({ verified, recent, dust, model, lastHour: last, stations: STATIONS.map(({ region: _, ...s }) => s), regionalDays });

const OUT = 'src/data/air.json';
// The committed copy ages, since the daily job does not commit: the published one is what must not get worse.
const PUBLISHED = 'https://aire-wurcia.pages.dev/air.json';
const published: unknown = await fetch(PUBLISHED, { signal: AbortSignal.timeout(15_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
if (!isPrevious(published)) console.warn(`${PUBLISHED} is not available: comparing with the committed copy only`);
const committed: unknown = await Bun.file(OUT).json().catch(() => null);
const problems = new Set([published, committed].filter(isPrevious).flatMap((p) => reportProblems(report, p, Date.now())).concat(reportProblems(report, null, Date.now())));
if (problems.size) {
	console.error(`Problems:\n- ${[...problems].join('\n- ')}`);
	if (process.env['ACCEPT_DATA'] !== 'true') process.exit(1);
	console.error('Accepted by hand');
}
await writeFile(OUT, `${JSON.stringify(report)}\n`);

console.log(`last hour ${last}, ${filled.size} station days filled from the regional site`);
console.table(report.years.map(({ year: y, measured, over }) => ({ year: y, measured, over })));
