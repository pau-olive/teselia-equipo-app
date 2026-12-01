// expo only inlines literal `process.env.EXPO_PUBLIC_*` reads, so each one is spelled out
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ''
const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '')
// base of the self-hosted update server (expo-updates manifest + android.json); empty = no updates
const UPDATES_URL = (process.env.EXPO_PUBLIC_UPDATES_URL ?? '').replace(/\/+$/, '')

// demo mode: forced with EXPO_PUBLIC_DEMO=1, or automatic when the backend is not configured
// (EXPO_PUBLIC_DEMO=0 turns it off even then). In demo there is no network: the session is fake and
// every /api/movil call is answered by src/demo with invented data.
const FALTA_BACKEND = SUPABASE_URL === '' || SUPABASE_ANON_KEY === '' || API_URL === ''
const DEMO = process.env.EXPO_PUBLIC_DEMO === '1' || (process.env.EXPO_PUBLIC_DEMO !== '0' && FALTA_BACKEND)

if (!DEMO && FALTA_BACKEND) {
	// eslint-disable-next-line no-console
	console.error('faltan EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY / EXPO_PUBLIC_API_URL en .env')
}

// `<project-ref>` of the auth cookie the web server reads (`sb-<ref>-auth-token`)
const PROJECT_REF = SUPABASE_URL.replace(/^https?:\/\//, '').split('.')[0] ?? ''

export const ENTORNO = {
	DEMO,
	SUPABASE_URL,
	SUPABASE_ANON_KEY,
	API_URL,
	UPDATES_URL,
	COOKIE_SESION: `sb-${PROJECT_REF}-auth-token`,
	// max wait for any api call before showing «Reintentar»
	TIMEOUT_MS: 20_000,
} as const
