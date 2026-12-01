import { peticion } from '@/api/cliente'

import type { CambiosTarea, Fecha, Id, Ok } from '@/api/tipos'

// the backend also accepts null to clear the due date (PATCH /api/movil/tareas/:id)
export type EdicionTarea = Omit<CambiosTarea, 'vence'> & { vence?: Fecha | null }

export const editarTarea = (tareaId: Id, cambios: EdicionTarea): Promise<Ok> =>
	peticion('PATCH', `/api/movil/tareas/${encodeURIComponent(tareaId)}`, { cuerpo: cambios })
