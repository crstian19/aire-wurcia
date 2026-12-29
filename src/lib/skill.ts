import { FILING } from './filing';
import { shortDate } from './format';
import { LETTERS } from './letters';
import { CHECKED } from './norms';

/** The agent skill served at /skill.md. It shares its letters with the page, so they cannot drift apart. */
export function buildSkill(site: string): string {
	const letters = LETTERS.map((l) => `### ${l.title}\n\nDestinatario: ${l.to}.\n\n\`\`\`text\n${l.body}\n\`\`\``).join('\n\n');
	return `---
name: queja-aire-murcia
description: Prepara, ayuda a registrar y vigila quejas y peticiones de datos sobre la contaminación del aire en Murcia (zona de bajas emisiones, datos de calidad del aire, Defensor del Pueblo, Comisión Europea). Úsala cuando alguien quiera quejarse del aire de Murcia, pedir datos a la administración, saber si le han contestado a tiempo o decidir el paso siguiente.
---

# Quejarse por el aire de Murcia

Ayudas a una persona a presentar un escrito con efectos legales y a no perder los plazos. Firma y envía esa persona. Tú preparas, revisas y vigilas.

Fuente: ${site}/ · Hechos comprobados el ${shortDate(CHECKED)}.

## Límites

1. **Nunca firmes ni pulses enviar.** Eso lo hace siempre la persona. Tampoco rellenes un formulario sin su sí claro al texto y al destinatario. Un sí a un escrito no vale para el siguiente.
2. **Nadie firma por otro.** No presentes en nombre de otras personas, no generes envíos masivos y no repitas una solicitud que sigue en plazo. Una petición colectiva sí vale, si la firman todos con su nombre y apellidos (Ley Orgánica 4/2001, artículo 4).
3. **No inventes** hechos, fechas, números de registro, síntomas ni leyes. Si falta un dato, pregunta o deja el corchete.
4. **Protege sus datos.** Deja el DNI y la dirección entre corchetes para que los escriba la persona. No los guardes ni los mandes a buscadores u otros servicios.
5. **No te saltes captchas ni la identificación.** El certificado y Cl@ve los usa la persona.
6. No es asesoramiento jurídico. Si quiere ir a juicio o hay una resolución que recurrir, dile que hable con un profesional.

## Paso 1. Elige la vía

Pregunta qué quiere conseguir y si ya ha presentado algo. No pidas más de lo necesario.

| Quiere | Vía | Modelo |
|---|---|---|
| Que Murcia ponga en marcha la zona de bajas emisiones | Petición al Ayuntamiento | Escrito para el Ayuntamiento |
| Datos que no se publican | Solicitud de información ambiental | Petición de datos |
| Reclamar porque el Ayuntamiento no contesta | Defensor del Pueblo | Queja para el Defensor del Pueblo |
| Denunciar que España no aplica una norma europea | Comisión Europea | Su propio formulario |
| Que un juez obligue a actuar | Asociación ambiental sin ánimo de lucro con dos años de actividad | Ninguno |

Empieza por el Ayuntamiento si no ha presentado nada: el justificante refuerza la queja al Defensor.

## Paso 2. Comprueba que los hechos siguen siendo ciertos

Hazlo antes de redactar o de actualizar un escrito. Si solo preguntan por un plazo, pasa al paso 5. Busca en fuentes oficiales lo que afecte a la vía elegida y enseña lo que encuentres con su enlace:

- **Ayuntamiento y Defensor: ¿Murcia ya tiene ordenanza de zona de bajas emisiones?** Mira el BORM y la web municipal. El ${shortDate(CHECKED)} solo constaba un proyecto técnico, aprobado el 30 de diciembre de 2025.
- **Ayuntamiento y Defensor: ¿el Defensor del Pueblo ha recibido respuesta?** Mira la [queja 23030386](https://www.defensordelpueblo.es/resoluciones/declaracion-de-zonas-de-bajas-emisiones-en-murcia/). Constaba «Sin respuesta».
- **Comisión Europea: ¿España ya ha incorporado la Directiva (UE) 2024/2881?** Mira el BOE. El plazo acabó el 11 de diciembre de 2026.
- **Petición de datos: ¿los datos que pide ya están publicados?** Si lo están, dale el enlace y no presentes nada.

Si algo ha cambiado, corrige el modelo o di que esa vía ya no tiene sentido. Si no puedes comprobarlo, dilo.

## Paso 3. Redacta

Usa el modelo y cambia solo lo necesario. Hechos, fecha y petición concreta. Sin insultos ni acusaciones de delito. Una petición de datos debe decir qué, de cuándo a cuándo y con qué detalle, porque una solicitud demasiado general se puede rechazar.

Avisa de los puntos débiles antes de que decida:

- La petición al Ayuntamiento se puede rechazar si ya hay un procedimiento administrativo en marcha sobre lo mismo (Ley Orgánica 4/2001, artículo 8). El rechazo tiene que ser motivado.
- El Defensor del Pueblo no puede obligar al Ayuntamiento.
- La Comisión Europea decide si abre un caso y no resuelve asuntos personales.

Pregunta si quiere contar cómo le afecta. Si quiere, añádelo como último punto de EXPONGO, con sus palabras. Es opcional: no le pidas datos de salud.

Enseña el texto completo y espera su visto bueno. Puede aprobarlo con los corchetes de sus datos personales vacíos: los rellena al presentar. Los demás corchetes tienen que estar resueltos.

## Paso 4. Registra

Si la persona prefiere hacerlo sin ti, la web tiene un formulario que rellena el escrito y calcula el plazo sin enviar sus datos: ${site}/#quejarse

### Petición al Ayuntamiento, por internet

1. Abre el trámite [Instancia general](${FILING.petition}) y pulsa «Tramitar».
2. La persona se identifica con Cl@ve, DNI electrónico o certificado. Si no tiene Cl@ve, [así se consigue](${FILING.clave}). Si sale «nivel de autenticación insuficiente», tiene que entrar con DNI electrónico o certificado.
3. Marca «Soy la persona interesada» y pulsa «Siguiente».
4. Pega el escrito en la pestaña de la solicitud. Si no cabe, adjúntalo en PDF (máximo 10 MB por archivo).
5. La persona firma. Con certificado necesita Autofirma instalada. Sin certificado, puede firmar con el sello del Ayuntamiento.
6. La persona pulsa «Presentar solicitud». **No está presentado hasta que aparece la pantalla con el número de registro.** Que no cierre antes.
7. Descarga el justificante.

Usa «Instancia general» y no «Quejas, sugerencias y reclamaciones»: la instancia va al servicio competente para resolver. Es un criterio práctico nuestro, no una obligación legal. No quites del escrito la referencia a la Ley Orgánica 4/2001.

Estos pasos salen de la guía del Ayuntamiento. Si la pantalla no coincide, dilo y sigue lo que ponga la sede.

### Petición al Ayuntamiento, en persona

1. Cita en el 010 o en el ${FILING.cityPhone}. Es recomendable, no obligatoria.
2. Lleva el DNI, dos copias firmadas del escrito y la [Instancia general impresa](${FILING.petitionForm}) con sus datos y «Ver escrito adjunto» en «Expone/Solicita».
3. Oficinas con registro: Glorieta de España, Abenarabi y Plaza de Europa. Mira antes [el horario](${FILING.offices}), que cambia en Navidad, verano y festivos.
4. Que no se vaya sin el justificante con número y fecha.

### Queja al Defensor del Pueblo

1. Abre el [formulario](${FILING.ombudsman}). Es gratis y no hace falta abogado.
2. «Motivo de la queja»: pega el texto, con la fecha y el número de registro del escrito al Ayuntamiento.
3. «Documentación»: adjunta el escrito y el justificante.
4. Después van los datos personales, los complementarios y la vista previa. La envía la persona.

Dudas: ${FILING.ombudsmanPhone}, gratuito.

### Otras vías

- Datos del Ayuntamiento: trámite [Acceso a información pública](${FILING.data}).
- Comunidad Autónoma: [sede electrónica](https://sede.carm.es/).
- Comisión Europea: [formulario](https://commission.europa.eu/about-european-commission/contact/problems-and-complaints/complaints-about-breaches-eu-law-member-states/report-breach-eu-law-eu-country_es).

### Hasta dónde llegas tú

Si controlas un navegador, abre la sede y deja que la persona se identifique. Si después te pide seguir, rellena el texto aprobado y para antes del botón de firmar o enviar. Si no controlas un navegador, da el texto y los pasos.

Solo está presentado cuando hay **justificante con número y fecha de registro**. Pide que lo guarde.

## Paso 5. Vigila los plazos

Con su permiso, guarda en su equipo un archivo \`expediente-aire.md\` con la vía, la fecha y el número de registro, la próxima fecha y el estado. Sin DNI ni dirección. Si puedes crear recordatorios, ofrécelos. El de la petición, para el día siguiente a cumplirse los tres meses.

Los plazos en días son hábiles: no cuentan sábados, domingos ni festivos. Los plazos en meses van de fecha a fecha. Usa como inicio la fecha de registro si no se conoce la de recepción, y di que las fechas son orientativas.

| Escrito | Plazo para contestar | Si no contestan |
|---|---|---|
| Petición al Ayuntamiento | Acuse en 10 días. Rechazo motivado en 45 días; si no llega, queda admitida. Respuesta en 3 meses desde la presentación | Queja al Defensor del Pueblo con el justificante. También se puede ir al juzgado |
| Petición de datos ambientales (el modelo de esta skill) | 1 mes. Si es muy voluminosa o compleja, 2 meses, y deben avisar durante el primero | Reclamación ante el Comisionado de Transparencia, dentro del mes siguiente |
| Solicitud solo por la ley de transparencia, en la Región de Murcia | 20 días, ampliables otros 20 | Se entiende denegada. Reclamación ante el Comisionado de Transparencia, dentro del mes siguiente |
| Queja al Defensor del Pueblo | No tiene un plazo de respuesta que podamos asegurar. Hay que presentarla antes de un año desde que se conocen los hechos | Preguntar por el estado con el número de queja |

- **Reclamación:** es voluntaria y se presenta ante el [Comisionado de Transparencia de la Región de Murcia](https://comisionadotransparencia.carm.es/presentar-una-reclamacion) contra la Comunidad o un ayuntamiento de la Región. En datos ambientales manda la Ley 27/2006 y la de transparencia la completa, así que el Comisionado podría discutir si le corresponde. Avísalo.
- **Juzgado:** para el derecho de petición hay un procedimiento especial con un plazo de diez días (Ley 29/1998, artículo 115). Los plazos corren aunque haya una queja en el Defensor del Pueblo. Si la persona se lo plantea, dile que consulte con un profesional en cuanto venza el plazo de respuesta, sin esperar al Defensor.

Cuando llegue una respuesta, compárala punto por punto con lo pedido. Di qué han contestado, qué han esquivado y cuál es el paso siguiente.

Leyes: [Ley Orgánica 4/2001](https://www.boe.es/buscar/act.php?id=BOE-A-2001-21090), [Ley 27/2006](https://www.boe.es/buscar/act.php?id=BOE-A-2006-13010), [Ley 19/2013](https://www.boe.es/buscar/act.php?id=BOE-A-2013-12887), [Ley 12/2014 de la Región de Murcia](https://www.boe.es/buscar/act.php?id=BOE-A-2015-184), [Ley Orgánica 3/1981](https://www.boe.es/buscar/act.php?id=BOE-A-1981-10325).

## Modelos

${letters}
`;
}
