/** Builds src/data/air.json from the EEA station files, the regional network for the hours the EEA lacks, and the CAMS model. */
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet';
import {
	annualMean, countYear, dailyMeans, DUST_DAY, EU2030, EU2030_YEAR, exceeds, hourlyProfile, mergeDaily, NO2_YEAR_NOW, type Sample, trailingMean,
} from '../src/lib/air';
import { fillGaps, parseRegional } from '../src/lib/regional';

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
			const r = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });
			if (!r.ok) throw new Error(`${r.status} ${url}`);
			return r;
		} catch (e) {
			if (attempt === 3) throw e;
			await new Promise((ok) => setTimeout(ok, attempt * 1500));
		}
	}
}

async function cached(name: string, url: string, keep: boolean): Promise<string> {
	const path = `${CACHE}/${name}`;
	if (!keep || !(await Bun.file(path).exists())) {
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

type Series = Map<string, Sample[]>;

async function load(dataset: number): Promise<Series> {
	const out: Series = new Map();
	await Promise.all(
		(await stationFiles(dataset)).map(async (url) => {
			const file = url.split('/').pop() as string;
			const path = await cached(`${dataset}_${file}`, url, dataset === VERIFIED);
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
	const past = end.endsWith('12-31');
	const json = await Bun.file(await cached(`cams_${year}.json`, url, past)).json();
	const pick = (k: string): Sample[] =>
		json.hourly.time.map((t: string, i: number) => ({
			hour: t.slice(0, 13), value: json.hourly[k][i] ?? Number.NaN, valid: json.hourly[k][i] !== null,
		}));
	return { dust: dailyMeans(pick('dust')), pm25: dailyMeans(pick('pm2_5')) };
}

async function regionalDay(station: string, day: string, keep: boolean): Promise<string> {
	const q = new URLSearchParams({
		tipo: 'tablaDatosDiarios', estacion: station, estacionDatosDiarios: station,
		fechaDatosDiarios: day.split('-').reverse().join('/'), contaminantesDatosDiarios: 'todos', tipodatos: 'grid',
	});
	return Bun.file(await cached(`region_${station.replaceAll(' ', '-')}_${day}.txt`, `${REGION}?${q}`, keep)).text();
}

const DAY = 86_400_000;
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);
const round = (v: number | null | undefined) => (v == null ? null : Math.round(v * 10) / 10);

await mkdir(CACHE, { recursive: true });
await mkdir('src/data', { recursive: true });
const [verified, recent] = await Promise.all([load(VERIFIED), load(UP_TO_DATE)]);
const last = [...recent.values()].flatMap((s) => s.filter((x) => x.valid)).reduce((m, s) => (s.hour > m ? s.hour : m), '');
if (!last) throw new Error('No recent station data');
const today = last.slice(0, 10);
const year = Number(today.slice(0, 4));

const elapsed: string[] = [];
for (let t = Date.UTC(year, 0, 1); t < Date.parse(today); t += DAY) elapsed.push(isoDay(t));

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
	for (const d of files) texts.push(await regionalDay(s.region, d, Date.parse(today) - Date.parse(d) > 7 * DAY));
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

const daily = (key: string) => mergeDaily(verified.get(key) ?? [], recent.get(key) ?? [], today);

const REF = STATIONS[0]?.id as string;
const pm10 = daily(`${REF}:pm10`);
const pm25 = daily(`${REF}:pm25`);
const refHours = recent.get(`${REF}:pm25`) ?? [];

const days = STATIONS.flatMap((s) => {
	const [a, b] = [daily(`${s.id}:pm25`), daily(`${s.id}:pm10`)];
	return [...a].filter(([d]) => d.startsWith(`${year}-`)).map(([d, v]) => ({
		d, s: s.id, pm25: round(v), pm10: round(b.get(d)), dust: dust.has(d) ? (dust.get(d) as number) >= DUST_DAY : null,
	}));
}).sort((a, b) => b.d.localeCompare(a.d) || (b.pm25 ?? 0) - (a.pm25 ?? 0));

const hoursOf = (key: string) => [...(recent.get(key) ?? []), ...(verified.get(key) ?? [])];
const refNo2 = hoursOf(`${REF}:no2`);
const firstNo2 = Number(refNo2.reduce((m, s) => (s.hour < m ? s.hour : m), '9999').slice(0, 4));
const no2Years = Array.from({ length: year - firstNo2 + 1 }, (_, i) => ({ year: firstNo2 + i, mean: round(annualMean(refNo2, firstNo2 + i)) }));
const law = {
	no2Over: no2Years.filter((y) => exceeds(y.mean ?? 0, NO2_YEAR_NOW)),
	year: {
		pm25: round(annualMean(refHours, year)), pm10: round(annualMean(hoursOf(`${REF}:pm10`), year)), no2: round(annualMean(refNo2, year)),
		no2Days: [...daily(`${REF}:no2`)].filter(([d, v]) => d.startsWith(`${year}-`) && exceeds(v, EU2030_YEAR.no2Day)).length,
	},
};
const calendar = elapsed.map((d) => ({ d, v: round(pm25.get(d)) }));

const firstYear = Number([...pm10.keys()][0]?.slice(0, 4));
const out = {
	lastHour: last,
	year,
	stations: STATIONS.map(({ region: _, ...s }) => ({
		...s,
		pm25: round(trailingMean(recent.get(`${s.id}:pm25`) ?? [], last)),
		pm10: round(trailingMean(recent.get(`${s.id}:pm10`) ?? [], last)),
		no2: round(trailingMean(recent.get(`${s.id}:no2`) ?? [], last)),
	})),
	pm10Years: Array.from({ length: year - firstYear + 1 }, (_, i) => countYear(firstYear + i, pm10, EU2030.pm10, dust)),
	law,
	calendar,
	regionalDays: [...filled].filter((k) => k.startsWith(`${REF}:pm25:`)).length,
	pm25Year: countYear(year, pm25, EU2030.pm25, dust),
	profiles: {
		winter: { month: `${year}-12`, values: hourlyProfile(refHours, `${year}-12`).map(round) },
		summer: { month: `${year}-07`, values: hourlyProfile(refHours, `${year}-07`).map(round) },
	},
	modelVsStation: elapsed.slice(-30).map((d) => ({ d, station: round(pm25.get(d)), model: round(model.get(d)) })),
	days,
};
await writeFile('src/data/air.json', `${JSON.stringify(out)}\n`);

console.log('last', last, 'days', days.length);
console.log('days filled from the regional site', filled.size);
console.table(out.pm10Years);
console.log(JSON.stringify(law, null, 1));
console.log('pm25', out.pm25Year, out.profiles, out.stations);
for (const t of [3, 5, 10, 20]) {
	const clean = (m: Map<string, number>, lim: number) =>
		years.map((y) => `${y}:${[...m].filter(([d, v]) => d.startsWith(`${y}-`) && v > lim && (dust.get(d) ?? 0) < t).length}`).join(' ');
	console.log(`dust<${t}  PM10>45 ${clean(pm10, 45)} | PM2.5>25 ${clean(pm25, 25)}`);
}
