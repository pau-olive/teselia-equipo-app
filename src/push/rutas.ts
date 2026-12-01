import type { Href } from 'expo-router'

// what a notice (in the list or in a push `data`) carries to decide where to go
export type DestinoAviso = {
	clienteId?: unknown
	ruta?: unknown
}

const RUTAS_APP = ['/clientes', '/activos', '/calendario', '/tareas', '/mas']

// clienteId → client file; else an in-app path from the push (`ruta: '/tareas'`); else null
export const rutaDeAviso = (destino: DestinoAviso): Href | null => {
	const { clienteId, ruta } = destino
	if ((typeof clienteId === 'string' && clienteId !== '') || typeof clienteId === 'number') {
		return `/clientes/${encodeURIComponent(String(clienteId))}` as Href
	}
	if (typeof ruta === 'string' && RUTAS_APP.some(r => ruta === r || ruta.startsWith(`${r}/`))) {
		return ruta as Href
	}
	return null
}
