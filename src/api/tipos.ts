// tipos de la api del contrato de la API móvil (rutas /api/movil/** de backend-web).
// el backend puede añadir campos, nunca quitar ni renombrar: aquí solo está lo mínimo garantizado.

export type Id = string
// fecha iso 8601
export type Fecha = string

export type Lista<T> = { items: T[]; total: number }

export type Paginacion = { limit?: number; offset?: number }
export type Busqueda = Paginacion & { q?: string }

export type Ok = { ok: true }
export type OkConId = { ok: true; id: Id }

// --- yo ---
export type Yo = {
	id: Id
	email: string
	nombre: string
	rol: string
	avatarUrl: string | null
}

// --- clientes ---
export type ClienteResumen = {
	id: Id
	nombre: string
	telefono: string | null
	email: string | null
	fase: string | null
	gestor: string | null
	ultimaActividad: Fecha | null
}

export type ClienteNota = { id: Id; texto: string; autor: string; fecha: Fecha }
export type ClienteActividad = { id: Id; tipo: string; texto: string; fecha: Fecha }

export type ClienteDetalle = {
	id: Id
	nombre: string
	telefono: string | null
	email: string | null
	fase: string | null
	gestor: string | null
	origen: string | null
	notas: ClienteNota[]
	actividad: ClienteActividad[]
	activos: { id: Id; titulo: string }[]
}

export type FiltroClientes = Busqueda & { mios?: boolean }

// --- activos ---
export type ActivoResumen = {
	id: Id
	titulo: string
	ciudad: string | null
	provincia: string | null
	precio: number | null
	tipo: string | null
	fotoUrl: string | null
}

export type ActivoDetalle = {
	id: Id
	titulo: string
	descripcion: string | null
	direccion: string | null
	ciudad: string | null
	provincia: string | null
	precio: number | null
	tipo: string | null
	superficie: number | null
	habitaciones: number | null
	fotos: string[]
	urlWeb: string | null
}

// --- tareas ---
export type Tarea = {
	id: Id
	titulo: string
	descripcion: string | null
	vence: Fecha | null
	hecha: boolean
	clienteId: Id | null
	clienteNombre: string | null
}

export type FiltroTareas = Paginacion & { estado?: 'pendientes' | 'hechas' }

export type NuevaTarea = {
	titulo: string
	descripcion?: string
	vence?: Fecha
	clienteId?: Id
}

export type CambiosTarea = {
	hecha?: boolean
	titulo?: string
	descripcion?: string
	vence?: Fecha
}

// --- calendario ---
export type TipoEvento = 'tarea' | 'llamada' | 'visita' | 'evento'

export type EventoCalendario = {
	id: Id
	titulo: string
	inicio: Fecha
	fin: Fecha | null
	tipo: TipoEvento
	clienteId: Id | null
	clienteNombre: string | null
}

export type RangoCalendario = { desde: Fecha; hasta: Fecha }

// --- notificaciones ---
export type Notificacion = {
	id: Id
	titulo: string
	texto: string | null
	fecha: Fecha
	leida: boolean
	enlace: string | null
}

export type ListaNotificaciones = Lista<Notificacion> & { noLeidas: number }

export type LeerNotificaciones = { ids?: Id[]; todas?: boolean }

// --- soporte ---
export type TicketResumen = {
	id: Id
	asunto: string
	estado: string
	fecha: Fecha
	ultimoMensaje: string | null
}

export type MensajeSoporte = {
	id: Id
	autor: string
	texto: string
	fecha: Fecha
	mio: boolean
}

export type TicketDetalle = {
	id: Id
	asunto: string
	estado: string
	mensajes: MensajeSoporte[]
}

export type NuevoTicket = { asunto: string; mensaje: string }
