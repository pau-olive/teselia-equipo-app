import { peticion } from '@/api/cliente'

import type { Lista, MensajeSoporte, Paginacion, TicketDetalle, TicketResumen } from '@/api/tipos'

// extra fields the backend already sends for soporte (see backend-web src/server/lib/movil/soporte.ts).
// the contract only guarantees the base ones, so everything here is optional.
export type EstadoIncidencia = 'abierta' | 'en_curso' | 'resuelta'

type Extras = {
	estadoTexto?: string
	asignadoA?: string | null
	creadoPor?: string | null
	mia?: boolean
}

export type IncidenciaResumen = TicketResumen & Extras
export type IncidenciaDetalle = Omit<TicketDetalle, 'mensajes'> & Extras & { mensajes: MensajeSoporte[] }

// only my incidencias (created or claimed by me): same board as /app/soporte on the web
export const getMisIncidencias = (pagina: Paginacion = {}): Promise<Lista<IncidenciaResumen>> =>
	peticion('GET', '/api/movil/soporte', { query: { ...pagina, mias: true } })

export const getIncidencia = (id: string): Promise<IncidenciaDetalle> =>
	peticion('GET', `/api/movil/soporte/${encodeURIComponent(id)}`)
