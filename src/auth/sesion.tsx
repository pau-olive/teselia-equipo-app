import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { ApiError } from '@/api/cliente'
import { getYo } from '@/api/endpoints'
import { supabase } from '@/lib/supabase'

import type { Yo } from '@/api/tipos'
import type { Session } from '@supabase/supabase-js'
import type { ReactNode } from 'react'

// cargando: reading the stored session · fuera: login screen · dentro: team member ·
// error: there is a session but /yo could not be checked (offline, server down)
export type EstadoSesion = 'cargando' | 'fuera' | 'dentro' | 'error'

export const SOLO_EQUIPO = 'Esta app es solo para el equipo de Teselia'

type ContextoSesion = {
	estado: EstadoSesion
	yo: Yo | null
	// message for the login screen (e.g. not a team member)
	aviso: string | null
	errorYo: string | null
	entrar: (email: string, contrasena: string) => Promise<string | null>
	salir: () => Promise<void>
	reintentar: () => void
}

const Contexto = createContext<ContextoSesion | null>(null)

const mensajeLogin = (mensaje: string): string =>
	/invalid login credentials/i.test(mensaje)
		? 'Email o contraseña incorrectos.'
		: /email not confirmed/i.test(mensaje)
			? 'Tienes que confirmar tu email antes de entrar.'
			: 'No se ha podido entrar. Revisa la conexión e inténtalo de nuevo.'

export const ProveedorSesion = ({ children }: { children: ReactNode }) => {
	const [estado, setEstado] = useState<EstadoSesion>('cargando')
	const [yo, setYo] = useState<Yo | null>(null)
	const [aviso, setAviso] = useState<string | null>(null)
	const [errorYo, setErrorYo] = useState<string | null>(null)

	const comprobarYo = useCallback(async (sesion: Session | null) => {
		if (sesion === null) {
			setYo(null)
			setEstado('fuera')
			return
		}
		try {
			const datos = await getYo()
			setYo(datos)
			setErrorYo(null)
			setAviso(null)
			setEstado('dentro')
		} catch (error) {
			if (error instanceof ApiError && (error.status === 403 || error.status === 401)) {
				setAviso(error.status === 403 ? SOLO_EQUIPO : error.message)
				setYo(null)
				await supabase.auth.signOut({ scope: 'local' })
				setEstado('fuera')
				return
			}
			setErrorYo(error instanceof ApiError ? error.message : 'No se ha podido comprobar tu usuario.')
			setEstado('error')
		}
	}, [])

	useEffect(() => {
		const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
			if (evento === 'SIGNED_OUT') {
				setYo(null)
				setEstado('fuera')
				return
			}
			if (evento !== 'INITIAL_SESSION' && evento !== 'SIGNED_IN') return
			// supabase-js: never await other supabase calls inside this callback (it deadlocks)
			setTimeout(() => void comprobarYo(sesion), 0)
		})
		return () => data.subscription.unsubscribe()
	}, [comprobarYo])

	const entrar = useCallback(async (email: string, contrasena: string) => {
		setAviso(null)
		const { error } = await supabase.auth.signInWithPassword({
			email: email.trim().toLowerCase(),
			password: contrasena,
		})
		return error === null ? null : mensajeLogin(error.message)
	}, [])

	const salir = useCallback(async () => {
		setAviso(null)
		await supabase.auth.signOut({ scope: 'local' })
	}, [])

	const reintentar = useCallback(() => {
		setEstado('cargando')
		void supabase.auth.getSession().then(({ data }) => comprobarYo(data.session))
	}, [comprobarYo])

	const valor = useMemo(
		() => ({ estado, yo, aviso, errorYo, entrar, salir, reintentar }),
		[estado, yo, aviso, errorYo, entrar, salir, reintentar],
	)

	return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export const useSesion = (): ContextoSesion => {
	const contexto = useContext(Contexto)
	if (contexto === null) throw new Error('useSesion fuera de <ProveedorSesion>')
	return contexto
}
