export interface Letter { id: string; title: string; to: string; body: string }

/** Texts people can copy. Personal data stays as [brackets]; the guided form fills them in the browser and sends nothing. */
export const LETTERS: Letter[] = [{
	id: 'ayuntamiento', title: 'Escrito para el Ayuntamiento', to: 'Ayuntamiento de Murcia',
	body: `Al Ayuntamiento de Murcia

[Nombre y apellidos], con DNI [número], nacionalidad [nacionalidad] y dirección para notificaciones en [dirección o correo electrónico], al amparo del artículo 29 de la Constitución y de la Ley Orgánica 4/2001, reguladora del derecho de petición,

EXPONGO

1. El artículo 14.3 de la Ley 7/2021 exige que los municipios de más de 50.000 habitantes tengan una zona de bajas emisiones antes de 2023.
2. La Junta de Gobierno aprobó el 30 de diciembre de 2025 un proyecto técnico (expediente 2025/035/002293). No me consta que se haya aprobado la ordenanza que lo aplique.
3. El Defensor del Pueblo recomendó al Ayuntamiento el 3 de diciembre de 2024 terminar los trámites sin más retrasos (queja 23030386).

SOLICITO

1. Que se apruebe la ordenanza y se ponga en funcionamiento la zona de bajas emisiones.
2. Que se me comunique el calendario previsto, con la fecha de aprobación inicial, la de aprobación definitiva y la de entrada en vigor.
3. Que se me indique qué órgano y qué concejalía son responsables de cada paso.
4. Que se me conteste por escrito en el plazo de tres meses que fija el artículo 11 de la Ley Orgánica 4/2001.

[Lugar y fecha]
[Firma]`,
}, {
	id: 'datos', title: 'Petición de datos', to: 'la administración que tenga los datos',
	body: `[Nombre y apellidos], con DNI [número] y dirección para notificaciones en [dirección o correo electrónico], al amparo de la Ley 27/2006, de acceso a la información ambiental, y de forma subsidiaria de la Ley 19/2013, de transparencia,

SOLICITO

1. [Qué datos pides], desde [fecha] hasta [fecha], con el detalle de [día, hora, estación o lugar].
2. Que se me entreguen en formato electrónico reutilizable, como CSV.
3. Si alguna parte no se puede entregar, que se me facilite el resto y el motivo concreto de cada exclusión.
4. Si ese organismo no tiene los datos, que remita esta solicitud al que los tenga y me lo comunique, conforme al artículo 10.2.b) de la Ley 27/2006.

[Lugar y fecha]
[Firma]`,
}, {
	id: 'defensor', title: 'Queja para el Defensor del Pueblo', to: 'Defensor del Pueblo',
	body: `Al Defensor del Pueblo

[Nombre y apellidos], con domicilio en [dirección], presento esta queja sobre la actuación del Ayuntamiento de Murcia.

HECHOS

1. Murcia no tiene en funcionamiento la zona de bajas emisiones que el artículo 14.3 de la Ley 7/2021 exigía antes de 2023.
2. Esa institución ya recomendó al Ayuntamiento terminar los trámites sin más retrasos el 3 de diciembre de 2024 (queja 23030386). En su web figura «Sin respuesta».
3. El [fecha] presenté un escrito en el registro del Ayuntamiento, con número [número de registro]. [No he recibido respuesta / La respuesta fue la que adjunto.]

SOLICITO

1. Que se pregunte al Ayuntamiento por qué no ha puesto en marcha la zona y qué calendario tiene.
2. Que se le recuerde su deber de responder a esa institución y a la ciudadanía.
3. Que se me informe del resultado.

Adjunto copia del escrito y del justificante de registro.

[Lugar y fecha]
[Firma]`,
}];
