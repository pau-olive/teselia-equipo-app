import { peticion } from '@/api/cliente'

import type { ClienteActividad, ClienteDetalle, ClienteResumen, FiltroClientes, Id, Lista } from '@/api/tipos'

// campos extra que da el backend de clientes (además del contrato mínimo de tipos.ts)

export type ClienteResumenMovil = ClienteResumen & { faseCodigo?: string | null }

// la web da una fila por cliente+activo: `total` cuenta filas (no personas) y la siguiente
// página empieza en `siguienteOffset`, no en items.length
export type ListaClientes = Lista<ClienteResumenMovil> & { siguienteOffset?: number }

export type ClienteActividadMovil = ClienteActividad & { detalle?: string | null }

export type ClienteDetalleMovil = Omit<ClienteDetalle, 'actividad' | 'notas'> & {
	faseCodigo?: string | null
	actividad: ClienteActividadMovil[]
	// el autor puede venir vacío
	notas: { id: Id; texto: string; autor: string | null; fecha: string }[]
}

export const getClientesMovil = (filtro: FiltroClientes = {}): Promise<ListaClientes> =>
	peticion('GET', '/api/movil/clientes', { query: filtro })

export const getClienteMovil = (clienteId: Id): Promise<ClienteDetalleMovil> =>
	peticion('GET', `/api/movil/clientes/${encodeURIComponent(clienteId)}`)
