import { getCalendario } from '@/api/endpoints'

import type { EventoCalendario, TipoEvento } from '@/api/tipos'

export type { TipoEvento }

// extra fields the backend sends on top of the contract (optional: older servers may omit them)
export type EventoAgenda = EventoCalendario & {
	// true when the event has a date but no time (the backend then sends `inicio` as YYYY-MM-DD)
	todoElDia?: boolean
}

// agenda between two Madrid days, both included (YYYY-MM-DD, max 62 days on the server)
export const getAgenda = async (desde: string, hasta: string): Promise<EventoAgenda[]> => {
	const res = await getCalendario({ desde, hasta })
	return res.items as EventoAgenda[]
}
