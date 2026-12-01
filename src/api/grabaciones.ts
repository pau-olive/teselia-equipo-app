import { peticion } from '@/api/cliente'

import type { Id, Ok } from '@/api/tipos'

export type PedirSubidaGrabacion = { contentType: string; tamano: number }
// signed upload url to the `call-recordings` bucket (folder equipo/<userId>/)
export type SubidaGrabacion = { uploadUrl: string; path: string }
export type GrabacionLista = { path: string }

const id = (valor: Id): string => encodeURIComponent(valor)

export const pedirSubidaGrabacion = (
	llamadaId: Id,
	cuerpo: PedirSubidaGrabacion,
): Promise<SubidaGrabacion> =>
	peticion('POST', `/api/movil/llamadas/${id(llamadaId)}/grabacion`, { cuerpo })

export const confirmarGrabacion = (llamadaId: Id, cuerpo: GrabacionLista): Promise<Ok> =>
	peticion('POST', `/api/movil/llamadas/${id(llamadaId)}/grabacion/lista`, { cuerpo })
