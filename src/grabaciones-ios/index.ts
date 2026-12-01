// iphone: subir a teselia la grabación nativa de llamadas de ios (se guarda en Notas) con la
// extensión «Teselia» del menú Compartir. ver README («Grabaciones en iPhone»).
export { avisarSubirGrabacionIOS, abrirNotas, GUIA_DOS_PASOS } from '@/grabaciones-ios/aviso'
export type { DatosLlamadaIOS } from '@/grabaciones-ios/aviso'
export {
	guardarLlamadaReciente,
	leerLlamadasRecientes,
	llamadaAutomatica,
} from '@/grabaciones-ios/almacen'
export type { LlamadaReciente } from '@/grabaciones-ios/almacen'
export { subirGrabacionIOS } from '@/grabaciones-ios/subir'
