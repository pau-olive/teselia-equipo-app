// in-memory stand-in for the supabase client used in demo mode: the login accepts any email and
// password, the session lives in memory (and in AsyncStorage so a reload keeps you inside) and the
// realtime channel never connects. Only the methods the app calls are implemented.
import AsyncStorage from '@react-native-async-storage/async-storage'

import type { Session, SupabaseClient } from '@supabase/supabase-js'

type Evento = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED'
type Oyente = (evento: Evento, sesion: Session | null) => void

const CLAVE = 'teselia:demo-sesion'

const sesionDemo = (email: string): Session => ({
	access_token: 'demo',
	refresh_token: 'demo',
	expires_in: 3600 * 24 * 365,
	expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 365,
	token_type: 'bearer',
	user: {
		id: '00000000-0000-4000-8000-000000000001',
		email,
		aud: 'authenticated',
		app_metadata: {},
		user_metadata: {},
		created_at: new Date().toISOString(),
	},
})

export const crearSupabaseDemo = (): SupabaseClient => {
	let sesion: Session | null = null
	const oyentes = new Set<Oyente>()
	const avisar = (evento: Evento) => oyentes.forEach(o => o(evento, sesion))

	const leida = AsyncStorage.getItem(CLAVE)
		.then(email => {
			sesion = email === null ? null : sesionDemo(email)
		})
		.catch(() => undefined)

	const canal = {
		on: () => canal,
		subscribe: (cb?: (estado: string, err?: Error) => void) => {
			cb?.('CLOSED')
			return canal
		},
		send: async () => 'ok',
		unsubscribe: async () => 'ok',
	}

	const auth = {
		getSession: async () => {
			await leida
			return { data: { session: sesion }, error: null }
		},
		refreshSession: async () => ({ data: { session: sesion, user: sesion?.user ?? null }, error: null }),
		onAuthStateChange: (oyente: Oyente) => {
			oyentes.add(oyente)
			void leida.then(() => oyente('INITIAL_SESSION', sesion))
			return { data: { subscription: { id: 'demo', callback: oyente, unsubscribe: () => oyentes.delete(oyente) } } }
		},
		signInWithPassword: async ({ email }: { email: string; password: string }) => {
			const correo = email.trim() === '' ? 'demo@example.com' : email.trim()
			sesion = sesionDemo(correo)
			await AsyncStorage.setItem(CLAVE, correo).catch(() => undefined)
			avisar('SIGNED_IN')
			return { data: { session: sesion, user: sesion.user }, error: null }
		},
		signOut: async () => {
			sesion = null
			await AsyncStorage.removeItem(CLAVE).catch(() => undefined)
			avisar('SIGNED_OUT')
			return { error: null }
		},
		startAutoRefresh: async () => undefined,
		stopAutoRefresh: async () => undefined,
	}

	return {
		auth,
		channel: () => canal,
		removeChannel: async () => 'ok',
	} as unknown as SupabaseClient
}
