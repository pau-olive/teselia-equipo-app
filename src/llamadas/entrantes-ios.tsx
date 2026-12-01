import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Notifications from 'expo-notifications'
import { useEffect } from 'react'
import { AppState, Platform } from 'react-native'

import { useSesion } from '@/auth/sesion'

import { TeseliaLlamadas } from '../../modules/teselia-llamadas'

// iPhone: cuando termina una llamada que te han hecho (y se cogió), avisa con una notificación
// para apuntarla en un cliente y subir la grabación de iOS. Solo funciona si la app estaba viva
// (iOS la suspende enseguida en segundo plano) y no sabe el número: lo elige el comercial.
const CLAVE_AVISADA = 'teselia.llamadas.entrante.avisada'
export const RUTA_ENTRANTE = '/mas/entrante'

export type LlamadaEntrante = { inicio: number; conectada: number; fin: number; duracionSeg: number }

export const leerEntrante = (): LlamadaEntrante | null => {
	const json = TeseliaLlamadas?.leerEntrante?.() ?? null
	if (json === null) return null
	try {
		const e = JSON.parse(json) as Partial<LlamadaEntrante>
		if (typeof e.inicio !== 'number' || typeof e.fin !== 'number') return null
		return {
			inicio: e.inicio,
			conectada: e.conectada ?? e.inicio,
			fin: e.fin,
			duracionSeg: e.duracionSeg ?? Math.round((e.fin - (e.conectada ?? e.inicio)) / 1000),
		}
	} catch {
		return null
	}
}

export const olvidarEntrante = (): void => TeseliaLlamadas?.borrarEntrante?.()

const avisar = async (): Promise<void> => {
	const e = leerEntrante()
	if (e === null || e.duracionSeg < 10) return
	const clave = String(e.fin)
	if ((await AsyncStorage.getItem(CLAVE_AVISADA)) === clave) return
	await AsyncStorage.setItem(CLAVE_AVISADA, clave)
	await Notifications.scheduleNotificationAsync({
		content: {
			title: '¿Era un cliente?',
			body: 'Toca para apuntar la llamada y subir la grabación.',
			data: { ruta: RUTA_ENTRANTE },
		},
		trigger: null,
	}).catch(() => undefined)
}

export const EntrantesIos = () => {
	const { estado } = useSesion()
	useEffect(() => {
		if (Platform.OS !== 'ios' || estado !== 'dentro' || TeseliaLlamadas?.leerEntrante === undefined) return
		void TeseliaLlamadas.empezarEscucha().catch(() => false)
		const evento = TeseliaLlamadas.addListener('onEstadoLlamada', e => {
			if (e.estado === 'colgada' && e.saliente === false && e.entrante) void avisar()
		})
		// por si el aviso llegó con la app dormida: al volver se mira si quedó una entrante sin avisar
		const sub = AppState.addEventListener('change', a => {
			if (a === 'active') void avisar()
		})
		void avisar()
		return () => {
			evento.remove()
			sub.remove()
		}
	}, [estado])
	return null
}
