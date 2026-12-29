import { num, shortDate } from './format';
import { CHECKED, zoneDelay } from './norms';

export interface TimelineEvent { date: string; title: string; body: string; source: string; href: string }

const BOE = 'https://www.boe.es';
const LAW = { source: 'BOE, Ley 7/2021, artículo 14.3', href: `${BOE}/buscar/act.php?id=BOE-A-2021-8447` };

/** Facts and URLs: research/01-zbe.md. */
export function buildTimeline(today: string): TimelineEvent[] {
	return [{
		date: '2021-05-21', title: 'La ley obliga',
		body: 'Los municipios de más de 50.000 habitantes tenían que establecer una zona de bajas emisiones **antes de 2023**.', ...LAW,
	}, {
		date: '2022-05-20', title: 'Fondos europeos para Murcia',
		body: 'Conceden **20.673.135 €** para transporte urbano sostenible y digitalización. No son solo para la zona de bajas emisiones.',
		source: 'Ministerio, orden de concesión',
		href: 'https://cdn.mitma.gob.es/portal-web-drupal/sede_electronica/subvenciones_prtr/2022-05-20_orden_concesion_ayudas_primera_convocatoria_prtr_eell_(f).pdf',
	}, {
		date: '2023-01-01', title: 'Vence el plazo',
		body: '**La ley la exigía** antes de este día.', ...LAW,
	}, {
		date: '2024-07-25', title: 'El Pleno pide hacerla',
		body: 'Con **23 votos a favor y 6 en contra**, insta al Gobierno local a diseñar la zona, aprobarla y regularla.',
		source: 'Ayuntamiento, acta del Pleno', href: 'https://web.murcia.es/sites/default/files/2024-11/MURCIA_PLENO_25VII2024.pdf',
	}, {
		date: '2024-12-03', title: 'Recomendación del Defensor del Pueblo',
		body: 'Recomienda aprobarla **«sin más dilaciones ni retrasos»**. En su ficha consta **«Sin respuesta»**.',
		source: 'Defensor del Pueblo, queja 23030386', href: `https://www.defensordelpueblo.es/resoluciones/declaracion-de-zonas-de-bajas-emisiones-en-murcia/`,
	}, {
		date: '2025-12-30', title: 'Hay proyecto técnico',
		body: 'La Junta de Gobierno aprueba el proyecto elaborado por la UPCT. **No es una ordenanza.**',
		source: 'Ayuntamiento, extracto de la Junta de Gobierno', href: 'https://web.murcia.es/sites/default/files/2026-01/extracto_jgl_30xii2025.pdf',
	}, {
		date: '2026-11-06', title: 'El Estado pide pruebas',
		body: 'Desde el 26 de noviembre, una zona **no cuenta como implantada** sin documentos que prueben, entre otras cosas, ordenanza, restricciones que se apliquen y sanciones.',
		source: 'BOE, Real Decreto 953/2026', href: `${BOE}/diario_boe/txt.php?id=BOE-A-2026-23268`,
	}, {
		date: today, title: 'Sin ordenanza',
		body: `**${num(zoneDelay(today))} días de retraso**. A ${shortDate(CHECKED)} **no hemos encontrado ordenanza ni restricciones en vigor**.`,
		source: 'Murcia Plaza, noviembre de 2026',
		href: 'https://murciaplaza.com/murciaplaza/murcia/entre-la-falta-de-multas-en-la-zbe-y-la-transformacion-del-soterramiento-los-frentes-abiertos-de-la-movilidad-en-murcia',
	}];
}
