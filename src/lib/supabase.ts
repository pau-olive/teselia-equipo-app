import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { AppState, Platform } from 'react-native'

import { ENTORNO } from '@/config/entorno'
import { crearSupabaseDemo } from '@/demo/supabase-demo'

const crearReal = () =>
	createClient(ENTORNO.SUPABASE_URL, ENTORNO.SUPABASE_ANON_KEY, {
		auth: {
			storage: AsyncStorage,
			persistSession: true,
			autoRefreshToken: true,
			detectSessionInUrl: false,
		},
	})

// in demo mode the client is an in-memory stand-in with the same surface the app uses
export const supabase: ReturnType<typeof crearReal> = ENTORNO.DEMO ? crearSupabaseDemo() : crearReal()

// refresh the token only while the app is in the foreground (supabase recommendation for react native)
if (Platform.OS !== 'web' && !ENTORNO.DEMO) {
	AppState.addEventListener('change', estado => {
		if (estado === 'active') {
			supabase.auth.startAutoRefresh()
		} else {
			supabase.auth.stopAutoRefresh()
		}
	})
}
