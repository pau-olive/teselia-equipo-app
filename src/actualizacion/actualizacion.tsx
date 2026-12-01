import Ionicons from '@expo/vector-icons/Ionicons'
import * as Updates from 'expo-updates'
import { useEffect, useState } from 'react'
import { AppState, Platform, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ENTORNO } from '@/config/entorno'
import { ESPACIO, RADIO, Texto, useColores } from '@/ui'

import { TeseliaGrabaciones } from '../../modules/grabaciones'

// la app se actualiza sola:
// - cambios de JS (pantallas, textos…): expo-updates con un servidor propio (EXPO_PUBLIC_UPDATES_URL). Al abrir ya se
//   mira (ON_LOAD); al volver a primer plano se baja en silencio y entra la próxima vez que se abra.
// - cambios nativos en Android: android.json dice la última versión del APK; si es más nueva se baja en
//   segundo plano y sale «Hay una actualización · Instalar». En iPhone lo hace TestFlight.
const ANDROID_JSON = ENTORNO.UPDATES_URL === '' ? null : `${ENTORNO.UPDATES_URL}/android.json`

const buscarOta = async (): Promise<void> => {
	if (__DEV__ || !Updates.isEnabled) return
	try {
		const r = await Updates.checkForUpdateAsync()
		if (r.isAvailable) await Updates.fetchUpdateAsync()
	} catch {
		// sin red o servidor caído: se vuelve a mirar la próxima vez
	}
}

const buscarApk = async (): Promise<void> => {
	if (ANDROID_JSON === null || Platform.OS !== 'android' || TeseliaGrabaciones?.descargarActualizacion === undefined)
		return
	try {
		const res = await fetch(`${ANDROID_JSON}?t=${String(Date.now())}`)
		if (!res.ok) return
		const j = (await res.json()) as { versionCode?: number; url?: string }
		const actual = TeseliaGrabaciones.versionCodeNativo?.() ?? 0
		if (typeof j.versionCode === 'number' && typeof j.url === 'string' && j.versionCode > actual)
			TeseliaGrabaciones.descargarActualizacion(j.url, j.versionCode)
	} catch {
		// se reintenta al volver a primer plano
	}
}

export const Actualizaciones = () => {
	const colores = useColores()
	const margen = useSafeAreaInsets()
	const [lista, setLista] = useState(false)

	useEffect(() => {
		const mirar = () => {
			void buscarOta()
			void buscarApk()
		}
		mirar()
		const sub = AppState.addEventListener('change', e => {
			if (e === 'active') mirar()
		})
		// ¿ya está bajado el APK nuevo?
		const t = setInterval(() => {
			const e = TeseliaGrabaciones?.estadoActualizacion?.() ?? 'ninguna'
			setLista(e.startsWith('lista'))
		}, 4000)
		return () => {
			sub.remove()
			clearInterval(t)
		}
	}, [])

	if (!lista) return null
	return (
		<View pointerEvents="box-none" style={[estilos.capa, { bottom: margen.bottom + 72 }]}>
			<Pressable
				onPress={() => TeseliaGrabaciones?.instalarActualizacion?.()}
				style={[estilos.banner, { backgroundColor: colores.primario }]}
			>
				<Ionicons name="cloud-download-outline" size={20} color="#fff" />
				<Texto style={estilos.texto}>Hay una actualización de Teselia Equipo</Texto>
				<Texto style={[estilos.texto, estilos.boton]}>Instalar</Texto>
			</Pressable>
		</View>
	)
}

const estilos = StyleSheet.create({
	capa: { position: 'absolute', left: ESPACIO.m, right: ESPACIO.m },
	banner: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s,
		paddingVertical: ESPACIO.s + 4,
		paddingHorizontal: ESPACIO.m,
		borderRadius: RADIO.l,
	},
	texto: { color: '#fff', flexShrink: 1 },
	boton: { marginLeft: 'auto', fontWeight: '700' },
})
