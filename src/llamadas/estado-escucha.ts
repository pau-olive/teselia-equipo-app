import { useSyncExternalStore } from 'react'

// estado de «Llamar en mi móvil» (escucha del portátil) para enseñarlo en Más → Grabaciones:
// si el canal está conectado y qué pasó con el último aviso recibido
export type EstadoEscucha = {
	canal: string
	ultimo: { cuando: number; texto: string; error: boolean } | null
}

let estado: EstadoEscucha = { canal: 'sin conectar', ultimo: null }
const oyentes = new Set<() => void>()

export const fijarCanal = (canal: string): void => {
	estado = { ...estado, canal }
	for (const o of oyentes) o()
}

export const anotarAviso = (texto: string, error: boolean): void => {
	estado = { ...estado, ultimo: { cuando: Date.now(), texto, error } }
	for (const o of oyentes) o()
}

export const useEstadoEscucha = (): EstadoEscucha =>
	useSyncExternalStore(
		o => {
			oyentes.add(o)
			return () => oyentes.delete(o)
		},
		() => estado,
	)
