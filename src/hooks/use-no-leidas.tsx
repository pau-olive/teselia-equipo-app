import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'

import { getNotificaciones } from '@/api/endpoints'
import { useSesion } from '@/auth/sesion'

import type { ReactNode } from 'react'

const CADA_MS = 60_000

type ContextoNoLeidas = { noLeidas: number; refrescar: () => void }

const Contexto = createContext<ContextoNoLeidas>({ noLeidas: 0, refrescar: () => undefined })

// unread counter for the «Más» tab badge; the notifications screen calls refrescar() after reading
export const ProveedorNoLeidas = ({ children }: { children: ReactNode }) => {
	const { estado } = useSesion()
	const [noLeidas, setNoLeidas] = useState(0)

	const refrescar = useCallback(() => {
		if (estado !== 'dentro') return
		getNotificaciones({ limit: 1 })
			.then(res => setNoLeidas(res.noLeidas))
			// the badge is a hint: on failure keep the last known value
			.catch(() => undefined)
	}, [estado])

	useEffect(() => {
		if (estado !== 'dentro') {
			setNoLeidas(0)
			return
		}
		refrescar()
		const intervalo = setInterval(() => {
			if (AppState.currentState === 'active') refrescar()
		}, CADA_MS)
		const suscripcion = AppState.addEventListener('change', s => {
			if (s === 'active') refrescar()
		})
		return () => {
			clearInterval(intervalo)
			suscripcion.remove()
		}
	}, [estado, refrescar])

	const valor = useMemo(() => ({ noLeidas, refrescar }), [noLeidas, refrescar])
	return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export const useNoLeidas = (): ContextoNoLeidas => useContext(Contexto)
