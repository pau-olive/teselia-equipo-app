import { peticion } from '@/api/cliente'

import type {
	ActivoDetalle,
	ActivoResumen,
	Busqueda,
	CambiosTarea,
	ClienteDetalle,
	ClienteResumen,
	EventoCalendario,
	FiltroClientes,
	FiltroTareas,
	Id,
	LeerNotificaciones,
	Lista,
	ListaNotificaciones,
	NuevaTarea,
	NuevoTicket,
	Ok,
	OkConId,
	Paginacion,
	RangoCalendario,
	Tarea,
	TicketDetalle,
	TicketResumen,
	Yo,
} from '@/api/tipos'

const id = (valor: Id): string => encodeURIComponent(valor)

// --- yo ---
export const getYo = (): Promise<Yo> => peticion<Yo>('GET', '/api/movil/yo')

// --- clientes ---
export const getClientes = (filtro: FiltroClientes = {}): Promise<Lista<ClienteResumen>> =>
	peticion('GET', '/api/movil/clientes', { query: filtro })

export const getCliente = (clienteId: Id): Promise<ClienteDetalle> =>
	peticion('GET', `/api/movil/clientes/${id(clienteId)}`)

export const crearNotaCliente = (clienteId: Id, texto: string): Promise<OkConId> =>
	peticion('POST', `/api/movil/clientes/${id(clienteId)}/notas`, { cuerpo: { texto } })

// --- activos ---
export const getActivos = (filtro: Busqueda = {}): Promise<Lista<ActivoResumen>> =>
	peticion('GET', '/api/movil/activos', { query: filtro })

export const getActivo = (activoId: Id): Promise<ActivoDetalle> =>
	peticion('GET', `/api/movil/activos/${id(activoId)}`)

// --- tareas ---
export const getTareas = (filtro: FiltroTareas = {}): Promise<Lista<Tarea>> =>
	peticion('GET', '/api/movil/tareas', { query: filtro })

export const crearTarea = (tarea: NuevaTarea): Promise<OkConId> =>
	peticion('POST', '/api/movil/tareas', { cuerpo: tarea })

export const actualizarTarea = (tareaId: Id, cambios: CambiosTarea): Promise<Ok> =>
	peticion('PATCH', `/api/movil/tareas/${id(tareaId)}`, { cuerpo: cambios })

// --- calendario ---
export const getCalendario = (rango: RangoCalendario): Promise<Lista<EventoCalendario>> =>
	peticion('GET', '/api/movil/calendario', { query: rango })

// --- notificaciones ---
export const getNotificaciones = (filtro: Paginacion = {}): Promise<ListaNotificaciones> =>
	peticion('GET', '/api/movil/notificaciones', { query: filtro })

export const leerNotificaciones = (cuales: LeerNotificaciones): Promise<Ok> =>
	peticion('POST', '/api/movil/notificaciones/leer', { cuerpo: cuales })

// --- soporte ---
export const getTickets = (filtro: Paginacion = {}): Promise<Lista<TicketResumen>> =>
	peticion('GET', '/api/movil/soporte', { query: filtro })

export const crearTicket = (ticket: NuevoTicket): Promise<OkConId> =>
	peticion('POST', '/api/movil/soporte', { cuerpo: ticket })

export const getTicket = (ticketId: Id): Promise<TicketDetalle> =>
	peticion('GET', `/api/movil/soporte/${id(ticketId)}`)

export const enviarMensajeSoporte = (ticketId: Id, texto: string): Promise<Ok> =>
	peticion('POST', `/api/movil/soporte/${id(ticketId)}/mensajes`, { cuerpo: { texto } })
