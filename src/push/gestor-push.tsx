import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'

import { leerNotificaciones } from '@/api'
import { registrarPushToken } from '@/api/notificaciones'
import { useSesion } from '@/auth/sesion'
import { useNoLeidas } from '@/hooks/use-no-leidas'
import { rutaDeAviso } from '@/push/rutas'
import { useColores } from '@/ui'

import type { PlataformaPush } from '@/api/notificaciones'
import type { Href } from 'expo-router'

// push while the app is open: show the banner too (the list refreshes the badge)
if (Platform.OS === 'android' || Platform.OS === 'ios') {
	Notifications.setNotificationHandler({
		handleNotification: async () => ({
			shouldShowBanner: true,
			shouldShowList: true,
			shouldPlaySound: true,
			shouldSetBadge: false,
		}),
	})
}

const CANAL_ANDROID = 'default'
const PANTALLA_AVISOS = '/mas/notificaciones' as Href

const plataforma = (): PlataformaPush | null =>
	Platform.OS === 'android' || Platform.OS === 'ios' ? Platform.OS : null

// Expo token when there is an EAS project (server sends through Expo's push service);
// without it, the native FCM / APNs token (server sends straight to Firebase / Apple)
const proyectoEas = (): string | undefined => {
	const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined
	return Constants.easConfig?.projectId ?? extra?.eas?.projectId
}

const obtenerToken = async (): Promise<string | null> => {
	const projectId = proyectoEas()
	if (projectId) {
		const { data } = await Notifications.getExpoPushTokenAsync({ projectId })
		return data
	}
	const { data } = await Notifications.getDevicePushTokenAsync()
	return typeof data === 'string' ? data : null
}

// Guards against loops (build 8 sent ~300 req/s to /api/movil/push-token on 30-nov-2026 and took the
// web down): the same token is not re-sent for 6 h, nothing is sent more than once every 30 s, and a
// failure is not retried until the wait is over. Module level so it survives remounts
const ESPERA_MISMO_TOKEN_MS = 6 * 60 * 60 * 1000
const ESPERA_MINIMA_MS = 30 * 1000
let ultimoEnviado: { clave: string; cuando: number } | null = null
// when registrar() last asked the OS for the token (the listener ignores the echo of that request)
let ultimoIntento = 0

const enviarToken = async (usuario: string, token: string, so: PlataformaPush): Promise<void> => {
	const clave = `${usuario}|${so}|${token}`
	const ahora = Date.now()
	if (ultimoEnviado !== null) {
		const pasado = ahora - ultimoEnviado.cuando
		if (ultimoEnviado.clave === clave && pasado < ESPERA_MISMO_TOKEN_MS) return
		if (pasado < ESPERA_MINIMA_MS) return
	}
	ultimoEnviado = { clave, cuando: ahora }
	await registrarPushToken(token, so)
}

// asks permission once per login and sends the token; any failure is ignored on purpose
// (Expo Go on Android, no Firebase yet, endpoint not deployed…): push is a bonus, the app works without it
const registrar = async (usuario: string, color: string): Promise<void> => {
	const so = plataforma()
	if (so === null || !Device.isDevice) return
	if (so === 'android') {
		// Android 13+: the channel must exist before asking for the token
		await Notifications.setNotificationChannelAsync(CANAL_ANDROID, {
			name: 'Avisos',
			importance: Notifications.AndroidImportance.HIGH,
			vibrationPattern: [0, 250, 250, 250],
			lightColor: color,
		})
	}
	let { status } = await Notifications.getPermissionsAsync()
	if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status
	if (status !== 'granted') return
	ultimoIntento = Date.now()
	const token = await obtenerToken()
	if (token !== null) await enviarToken(usuario, token, so)
}

const texto = (valor: unknown): string | null =>
	typeof valor === 'string' && valor !== '' ? valor : null

// mounted once inside the session: permission + token after login, and opening the right
// screen when a push is tapped (also when the tap launched the app from closed)
export const GestorPush = () => {
	const { estado, yo } = useSesion()
	const { refrescar } = useNoLeidas()
	const router = useRouter()
	const colores = useColores()
	const registradoPara = useRef<string | null>(null)
	const atendidas = useRef(new Set<string>())
	const ultimaRespuesta = Notifications.useLastNotificationResponse()

	// 1. permission + token, once per signed-in user (and again if the OS rotates the token)
	useEffect(() => {
		if (estado !== 'dentro' || yo === null || plataforma() === null) {
			if (estado === 'fuera') registradoPara.current = null
			return
		}
		const usuario = yo.id
		if (registradoPara.current !== usuario) {
			registradoPara.current = usuario
			registrar(usuario, colores.primario).catch(() => undefined)
		}
		// OJO: asking for the token (getExpoPushTokenAsync / getDevicePushTokenAsync) fires this listener
		// on iOS, so it must never call registrar() freely: that asks for the token again -> endless loop.
		// Without EAS the listener already brings the token to send; with EAS (Expo token needed) it
		// re-runs registrar at most every 30 s, ignoring the echo of the request registrar itself made
		const cambioToken = Notifications.addPushTokenListener(({ data }) => {
			const so = plataforma()
			if (so === null || typeof data !== 'string' || data === '') return
			if (!proyectoEas()) {
				enviarToken(usuario, data, so).catch(() => undefined)
				return
			}
			if (Date.now() - ultimoIntento < ESPERA_MINIMA_MS) return
			registrar(usuario, colores.primario).catch(() => undefined)
		})
		// a push arrived with the app open: update the unread badge
		const recibida = Notifications.addNotificationReceivedListener(() => refrescar())
		return () => {
			cambioToken.remove()
			recibida.remove()
		}
	}, [estado, yo, refrescar, colores.primario])

	// 2. tap on a push → its screen (client file if it has clienteId, else the notices list)
	useEffect(() => {
		if (estado !== 'dentro' || !ultimaRespuesta) return
		if (ultimaRespuesta.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return
		const clave = ultimaRespuesta.notification.request.identifier
		if (atendidas.current.has(clave)) return
		atendidas.current.add(clave)

		const datos = (ultimaRespuesta.notification.request.content.data ?? {}) as Record<string, unknown>
		const notificacionId = texto(datos.notificacionId)
		if (notificacionId !== null) {
			leerNotificaciones({ ids: [notificacionId] })
				.then(refrescar)
				.catch(() => undefined)
		}
		const destino = rutaDeAviso({ clienteId: datos.clienteId, ruta: datos.ruta }) ?? PANTALLA_AVISOS
		// next tick: on a cold start the tabs mount in this same render. not cancelled on cleanup
		// on purpose: clearing the last response below re-renders this effect before the timer fires
		setTimeout(() => {
			router.push(destino)
			refrescar()
		}, 0)
		void Notifications.clearLastNotificationResponseAsync().catch(() => undefined)
	}, [estado, ultimaRespuesta, router, refrescar])

	return null
}
