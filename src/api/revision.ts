import { peticion } from '@/api/cliente'

import type { Id } from '@/api/tipos'

// «Revisar llamada»: la grabación se transcribe en el servidor y la IA propone resumen, datos del
// cliente y tareas. Nada se guarda en la ficha hasta que el comercial lo confirma aquí.
// (backend-web: /api/movil/llamadas/[id]/revision y /api/movil/llamadas/revisiones)

export type EstadoRevision = 'sin_grabacion' | 'transcribiendo' | 'lista' | 'fallo' | 'aplicada'

export type PropuestaLlamada = {
	resumen: string[]
	queBusca: string | null
	presupuesto: number | null
	capital: number | null
	experiencia: string | null
	zonas: string[]
	dudas: string | null
	financiacion: 'si' | 'no' | null
	siguientePaso: string | null
}

export type TareaPropuesta = {
	titulo: string
	vence: string | null
	descripcion: string | null
	// frase literal de la llamada en la que se basa (versiones nuevas del servidor)
	cita?: string | null
	hora?: string | null
}

// valoración comercial de la llamada que hace la IA (0-10)
export type PuntuacionLlamada = {
	nota: number
	criterios: { clave: string; etiqueta: string; nota: number }[]
	bien: string[]
	mejorar: string[]
}

export type TipoEnvio = 'nda' | 'homologacion' | 'financiacion' | 'informe'

export type Preferencias = {
	objetivo: string | null
	tiposActivo: string[]
	categorias: string[]
	aceptaOcupados: string | null
	formaPago: string | null
	perfilInversor: string | null
	ocupacion: string | null
	conocimientoNpl: string | null
	canalesContacto: string[]
}

export type RevisionLlamada = {
	llamadaId: Id
	clienteId: Id | null
	clienteNombre: string | null
	fecha: string | null
	estado: EstadoRevision
	transcripcion: string | null
	propuesta: PropuestaLlamada | null
	tareas: TareaPropuesta[]
	// versiones nuevas del servidor (pueden faltar en una antigua)
	envios?: { tipo: TipoEnvio; activo: string | null; cita?: string | null }[]
	puntuacion?: PuntuacionLlamada | null
	// llamada sin conversación (buzón, se corta…): la IA no la analiza
	corta?: boolean
	// lo que deduce el servidor de la transcripción: si lo cogió o fue buzón / no contestó
	resultadoAuto?: 'contesto' | 'no_contesto' | null
	preferencias?: Preferencias
	audioUrl?: string | null
	activos?: { id: string; titulo: string }[]
	iaFallo: boolean
	error: string | null
}

export type AplicarRevision = PropuestaLlamada & {
	tareas: (Omit<TareaPropuesta, 'cita'> & { hora?: string | null })[]
	envios: {
		tipo: TipoEnvio
		assetId: string | null
		canal: 'whatsapp' | 'email' | null
	}[]
	preferencias: Preferencias
}

export type ResultadoEnvio = {
	tipo: TipoEnvio
	ok: boolean
	mensaje: string | null
}

const id = (valor: Id): string => encodeURIComponent(valor)

export const getRevision = (llamadaId: Id): Promise<RevisionLlamada> =>
	peticion('GET', `/api/movil/llamadas/${id(llamadaId)}/revision`)

export const aplicarRevision = (
	llamadaId: Id,
	cuerpo: AplicarRevision,
): Promise<{ ok: true; tareas: number; envios?: ResultadoEnvio[] }> =>
	peticion('POST', `/api/movil/llamadas/${id(llamadaId)}/revision`, { cuerpo })

export const getRevisionesPendientes = (): Promise<{
	items: RevisionLlamada[]
	total: number
}> => peticion('GET', '/api/movil/llamadas/revisiones')
