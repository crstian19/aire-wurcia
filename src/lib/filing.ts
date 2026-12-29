/** Where and how to file, shared by the page and the agent skill so they cannot drift apart. */
export const FILING = {
	petition: 'https://sede.murcia.es/ficha-procedimiento/11',
	petitionForm: 'https://sede.murcia.es/sites/default/files/doctramites/doc5080DC.pdf',
	data: 'https://sede.murcia.es/ficha-procedimiento/651',
	offices: 'https://web.murcia.es/informacion/ubicacion-y-gestiones-servicio-de-informacion-ciudadana',
	clave: 'https://clave.gob.es/registro/como-puedo-registrarme',
	ombudsman: 'https://portal-sac.defensordelpueblo.es/es/form/queja',
	cityPhone: '968 22 95 49',
	ombudsmanPhone: '900 101 025',
} as const;
