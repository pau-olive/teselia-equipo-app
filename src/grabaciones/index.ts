import { Platform } from 'react-native'

import { arrancarCola, encolar } from '@/grabaciones/cola'
import { grabacionesDisponibles } from '@/grabaciones/permiso'

export type { EstadoTrabajo, Trabajo } from '@/grabaciones/cola'
export { borrarTerminados, escucharCola, procesarCola } from '@/grabaciones/cola'
export { estadoPermiso, grabacionesDisponibles, pedirPermiso } from '@/grabaciones/permiso'
export type { EstadoPermiso } from '@/grabaciones/permiso'

type Fecha = string | number | Date

const aMs = (fecha: Fecha): number => (fecha instanceof Date ? fecha.getTime() : new Date(fecha).getTime())

/*
 * Called by the calls module right after a call is registered (POST /api/movil/llamadas → id).
 * Android: queues the job «find the Samsung recording of this call (±2 min) → signed url → upload → confirm»,
 * persisted and retried until it works. iPhone / web / Expo Go: does nothing. Never throws.
 */
export const subirGrabacionDe = async (
	llamadaId: string,
	telefono: string | null,
	inicio: Fecha,
	fin: Fecha | null,
): Promise<void> => {
	if (Platform.OS !== 'android' || !grabacionesDisponibles()) return
	try {
		const inicioMs = aMs(inicio)
		if (!Number.isFinite(inicioMs)) return
		const finMs = fin === null ? null : aMs(fin)
		arrancarCola()
		await encolar({
			llamadaId: String(llamadaId),
			telefono,
			inicioMs,
			finMs: finMs !== null && Number.isFinite(finMs) ? finMs : null,
		})
	} catch {
		// never break the call flow because of the recording
	}
}

// keeps retrying pending uploads from a previous session as soon as anything imports this module
arrancarCola()
