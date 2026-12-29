import { NO2_YEAR_NOW } from './air';
import { num, shortDate } from './format';

export interface Law { no2Over: { year: number; mean: number | null }[] }
export interface Norm {
	title: string; who: string; asks: string; fact: string; but?: string;
	kind: 'broken' | 'over' | 'reported'; status: string; source: string; href: string;
}
export interface EuropeRule { when: string; title: string; text: string; source: string; href: string }

/** Last time somebody checked by hand that these facts still hold. */
export const CHECKED = '2026-12-29';
/** Nobody updates the legal facts for us: nag every 30 days until somebody checks them. */
export function reviewReminder(today: string, checked = CHECKED): string {
	const days = Math.round((Date.parse(today) - Date.parse(checked)) / 86_400_000);
	return days > 0 && days % 30 === 0 ? `aire.wurcia: hace ${days} días que nadie revisa los datos legales (src/lib/norms.ts).` : '';
}
/** Two calendar years after a year over the 2030 values: Directive (EU) 2024/2881, article 19.4 */
export const roadmapDeadline = (year: number) => `${year + 2}-12-31`;

const list = (xs: string[]) => new Intl.ListFormat('es').format(xs);
const RD102 = { source: 'Real Decreto 102/2011, anexo I', href: 'https://www.boe.es/buscar/act.php?id=BOE-A-2011-1645' };
const MINISTRY = 'https://www.miteco.gob.es/content/dam/miteco/es/calidad-y-evaluacion-ambiental/sgalsi/atm%C3%B3sfera-y-calidad-del-aire/informes';
const DIRECTIVE = { source: 'Directiva (UE) 2024/2881', href: 'https://eur-lex.europa.eu/eli/dir/2024/2881/oj?locale=es' };

/** Days since the low-emission zone became compulsory. */
export const zoneDelay = (today: string) => Math.round((Date.parse(today) - Date.parse('2023-01-01')) / 86_400_000);

/** Measured rules drop out by themselves when the data no longer supports them. */
export function buildNorms(law: Law, today: string): Norm[] {
	const norms: Norm[] = [{
		title: 'Zona de bajas emisiones', who: 'Ayuntamiento de Murcia',
		asks: 'tenerla en marcha **antes de 2023** en los municipios de más de 50.000 habitantes.',
		fact: `**${num(zoneDelay(today))} días de retraso**. Lo único que hemos encontrado es un proyecto técnico, aprobado el 30 de diciembre de 2025. **Sin ordenanza, sigue siendo papel.**`,
		but: `Situación comprobada el ${shortDate(CHECKED)}.`,
		kind: 'broken', status: 'Incumplida', source: 'Ley 7/2021, artículo 14.3', href: 'https://www.boe.es/buscar/act.php?id=BOE-A-2021-8447',
	}, {
		title: 'Ni al Defensor del Pueblo le contestaron', who: 'Ayuntamiento de Murcia',
		asks: 'aprobar la zona de bajas emisiones **«sin más dilaciones ni retrasos»**. Es una recomendación de diciembre de 2024.',
		fact: 'Murcia fue **uno de los tres ayuntamientos que no enviaron el informe** que se les pidió. En la ficha del Defensor consta **«Sin respuesta»**.',
		kind: 'reported', status: 'Sin respuesta', source: 'Defensor del Pueblo, queja 23030386',
		href: 'https://www.defensordelpueblo.es/resoluciones/declaracion-de-zonas-de-bajas-emisiones-en-murcia/',
	}];
	if (law.no2Over.length) norms.push({
		title: 'Dióxido de nitrógeno (NO₂)', who: 'Comunidad Autónoma y Ayuntamiento',
		asks: `no pasar de **${NO2_YEAR_NOW} µg/m³** de media al año.`,
		fact: `La estación de San Basilio, en Murcia, **lo superó en ${list(law.no2Over.map((y) => String(y.year)))}**, con ${list(law.no2Over.map((y) => num(y.mean ?? 0)))} µg/m³.`,
		but: '**Ahora cumple** ese límite, que es de 2010. El de 2030 baja a la mitad y **esa estación lo supera**.',
		kind: 'over', status: 'Superado', ...RD102,
	});
	norms.push({
		title: 'Ozono', who: 'Comunidad Autónoma',
		asks: 'no pasar de 120 µg/m³ **más de 25 días al año**, de media en tres años.',
		fact: 'Varias zonas de la Región lo superaron hasta 2019. **En 2025 lo ha vuelto a superar el Altiplano.**',
		but: 'Es **un valor objetivo, no un límite**. Entre 2020 y 2024 no se superó, y el dato del Altiplano sale de un solo año.',
		kind: 'over', status: 'Superado', source: 'Ministerio, evaluación de 2025', href: `${MINISTRY}/20261217_Informe_evaluacion_calidad_aire_Espana_2025.pdf`,
	}, {
		title: 'Partículas PM10', who: 'Comunidad Autónoma',
		asks: 'no pasar de 50 µg/m³ **más de 35 días al año**.',
		fact: 'En 2024, Lorca pasó de 50 µg/m³ **47 días** y la estación de San Basilio, en Murcia, **38**. En 2025, Lorca volvió a pasarse, con **38**.',
		but: 'La ley deja descontar el polvo sahariano. Con ese descuento quedan en 20, 20 y 15 días, y **el límite se cumple**.',
		kind: 'reported', status: 'Cumple de milagro', source: 'Ministerio, evaluación de 2024', href: `${MINISTRY}/2026-06-11_Informe_evaluacion_calidad_aire_Espana_2024.pdf`,
	}, {
		title: 'Plan de calidad del aire', who: 'Comunidad Autónoma',
		asks: '**aprobar un plan de mejora** cuando se superan los valores legales.',
		fact: 'El último que hemos encontrado **acabó en 2018**. El de 2020-2025, que incluía el ozono, **no pasó de borrador**.',
		but: 'En marzo de 2026, el TSJ de Murcia **dio la razón a la Comunidad**: con los datos que examinó, no estaba obligada a aprobarlo.',
		kind: 'reported', status: 'Sin plan', source: 'Comentario de la sentencia STSJ MU 639/2026',
		href: 'https://www.actualidadjuridicaambiental.com/en/jurisprudencia-al-dia-murcia-contaminacion-atmosferica/',
	});
	return norms;
}

/** `failed` and `total`: limits of 2030 that this year's air exceeds, and how many are compared. */
export function buildEurope(year: number, failed: number, total: number): { due: EuropeRule[]; next: EuropeRule[] } {
	const due: EuropeRule[] = [{
		when: '11 de diciembre de 2026', title: 'Llevar la nueva directiva a la ley española',
		text: `Responde el Gobierno de España. A ${shortDate(CHECKED)} **no la hemos encontrado en el BOE**, y el Ministerio la da aún en trámite.`,
		source: 'Ministerio, consulta del proyecto', href: 'https://www.miteco.gob.es/es/calidad-y-evaluacion-ambiental/participacion-publica/pp-sgpc-2026-ip-apl-rs-aj.html',
	}, {
		when: 'Cuando se supera un límite', title: 'Un plan que lo arregle lo antes posible',
		text: 'El Tribunal de Justicia de la UE dejó claro que **se puede exigir ante un juez**.',
		source: 'Sentencia ClientEarth, C-404/13', href: 'https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:62013CJ0404',
	}, {
		when: 'En un mes', title: 'Contestar a quien pide información ambiental',
		text: '**Obliga a todas las administraciones.** El plazo sube a dos meses si la petición es muy compleja.',
		source: 'Directiva 2003/4/CE', href: 'https://eur-lex.europa.eu/eli/dir/2003/4/oj?locale=es',
	}];
	const next: EuropeRule[] = [];
	if (failed) next.push({
		when: `Antes de acabar ${roadmapDeadline(year).slice(0, 4)}`, title: 'Una hoja de ruta para bajar la contaminación',
		text: `**Es obligatoria** si una zona supera en ${year} los valores de 2030. La estación de San Basilio, en Murcia, **supera ${failed} de los ${total}** que miramos, con datos provisionales.`,
		source: `${DIRECTIVE.source}, artículo 19.4`, href: DIRECTIVE.href,
	});
	next.push({
		when: '1 de enero de 2030', title: 'Límites mucho más bajos',
		text: 'El máximo anual de NO₂ y el de PM10 pasan **de 40 a 20 µg/m³**. España puede pedir prórrogas para algunas zonas.',
		...DIRECTIVE,
	});
	return { due, next };
}
