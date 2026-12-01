import Ionicons from '@expo/vector-icons/Ionicons'
import * as Notifications from 'expo-notifications'
import { useEffect, useRef, useState } from 'react'
import { Animated, AppState, Platform, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ApiError } from '@/api/cliente'
import { canjearLlamar, getLlaveDispositivo } from '@/api/llamadas'
import { getDispositivoId, registrarDispositivo } from '@/dispositivo/dispositivo'
import { ENTORNO } from '@/config/entorno'
import { anotarAviso, fijarCanal } from '@/llamadas/estado-escucha'
import { grabacionAutomaticaActiva, servicioGrabacionVivo } from '@/grabaciones/grabacion-automatica'
import { useSesion } from '@/auth/sesion'
import { supabase } from '@/lib/supabase'
import { HojaResultado } from '@/llamadas/HojaResultado'
import { iniciarLlamada, registrarLlamadaNativa } from '@/llamadas/llamar'
import { ESPACIO, RADIO, Texto, useColores, useSombra } from '@/ui'

import type { RealtimeChannel } from '@supabase/supabase-js'

import { TeseliaGrabaciones } from '../../modules/grabaciones'

const DURACION_AVISO_MS = 6000

type Aviso = { texto: string; error: boolean }

// el canal es público: solo trae un token firmado, sin teléfono ni nombre
const leeToken = (
	payload: unknown,
): { token: string; solicitudId: string | null; dispositivoId: string | null } | null => {
	if (typeof payload !== 'object' || payload === null) return null
	const p = payload as Record<string, unknown>
	if (typeof p.token !== 'string' || p.token === '') return null
	return {
		token: p.token,
		solicitudId: typeof p.solicitudId === 'string' ? p.solicitudId : null,
		dispositivoId: typeof p.dispositivoId === 'string' && p.dispositivoId !== '' ? p.dispositivoId : null,
	}
}

// con la sesión iniciada y la app en primer plano escucha «Llamar en el móvil» de la web
// (realtime broadcast `llamar:<userId>`, evento `llamar`) y llama al momento.
// también monta la hoja de resultado que sale al colgar cualquier llamada.
export const EscuchaPortatil = () => {
	const { estado } = useSesion()
	const [userId, setUserId] = useState<string | null>(null)
	const [enPrimerPlano, setEnPrimerPlano] = useState(AppState.currentState === 'active')
	// android con la grabación automática activada: el servicio de accesibilidad mantiene viva la app,
	// así que también escucha en segundo plano y con el móvil bloqueado (marca con TelecomManager)
	// si el servicio nativo ya escucha (app cerrada incluida), la app no se suscribe: llamaría dos veces
	const nativa = Platform.OS === 'android' && (TeseliaGrabaciones?.escuchaNativaActiva?.() ?? false)
	const escuchando = (enPrimerPlano || grabacionAutomaticaActiva()) && !nativa
	const [aviso, setAviso] = useState<Aviso | null>(null)
	const atendidas = useRef<string[]>([])
	const miDispositivo = useRef<string | null>(null)
	useEffect(() => {
		void getDispositivoId().then(id => {
			miDispositivo.current = id
		})
	}, [])
	const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
	// id del usuario de auth (el mismo que usa el servidor para el canal)
	useEffect(() => {
		if (estado !== 'dentro') {
			setUserId(null)
			return
		}
		let vivo = true
		void supabase.auth.getSession().then(({ data }) => {
			if (vivo) setUserId(data.session?.user.id ?? null)
		})
		return () => {
			vivo = false
		}
	}, [estado])

	useEffect(() => {
		const sub = AppState.addEventListener('change', e => setEnPrimerPlano(e === 'active'))
		return () => sub.remove()
	}, [])

	// este móvil en la cuenta (Sistema › Dispositivos de la web): en cuál suenan las llamadas del PC
	useEffect(() => {
		if (userId === null) return
		void registrarDispositivo()
		const sub = AppState.addEventListener('change', e => {
			if (e === 'active') void registrarDispositivo()
		})
		return () => sub.remove()
	}, [userId])

	// llave del dispositivo para el servicio nativo de Android (llamadas del portátil y avisos)
	useEffect(() => {
		if (userId === null || Platform.OS !== 'android' || TeseliaGrabaciones?.configurarDispositivo === undefined)
			return
		Promise.all([getLlaveDispositivo(), getDispositivoId()])
			.then(([r, dispositivoId]) =>
				TeseliaGrabaciones?.configurarDispositivo(
					ENTORNO.API_URL,
					ENTORNO.SUPABASE_URL,
					ENTORNO.SUPABASE_ANON_KEY,
					r.uid,
					r.llave,
					dispositivoId,
				),
			)
			.catch(() => undefined)
	}, [userId])

	// llamada hecha por el servicio nativo con la app cerrada → hoja de resultado al volver
	useEffect(() => {
		if (Platform.OS !== 'android' || TeseliaGrabaciones?.leerLlamadaNativa === undefined) return
		const recoger = () => {
			const json = TeseliaGrabaciones?.leerLlamadaNativa() ?? null
			if (json === null) return
			TeseliaGrabaciones?.borrarLlamadaNativa()
			void registrarLlamadaNativa(json)
		}
		recoger()
		const sub = AppState.addEventListener('change', e => {
			if (e === 'active') recoger()
		})
		const evento = TeseliaGrabaciones?.addListener('onLlamadaNativa', recoger)
		return () => {
			sub.remove()
			evento?.remove()
		}
	}, [])

	useEffect(() => {
		return () => {
			if (temporizador.current !== null) clearTimeout(temporizador.current)
		}
	}, [])

	useEffect(() => {
		if (userId === null || !escuchando) {
			fijarCanal(userId === null ? 'sin sesión' : 'pausado (app en segundo plano)')
			return
		}

		const enseña = (nuevo: Aviso) => {
			setAviso(nuevo)
			if (temporizador.current !== null) clearTimeout(temporizador.current)
			temporizador.current = setTimeout(() => setAviso(null), DURACION_AVISO_MS)
		}

		const canal: RealtimeChannel = supabase
			.channel(`llamar:${userId}`)
			.on('broadcast', { event: 'llamar' }, ({ payload }) => {
				const recibido = leeToken(payload)
				if (recibido === null) return
				// la llamada es para otro móvil de la cuenta: ni aviso ni nada
				if (recibido.dispositivoId !== null && recibido.dispositivoId !== miDispositivo.current) return
				anotarAviso('Aviso recibido del portátil', false)
				// la web puede reintentar el envío: cada solicitud se atiende una sola vez
				const clave = recibido.solicitudId ?? recibido.token
				if (atendidas.current.includes(clave)) return
				atendidas.current = [...atendidas.current.slice(-19), clave]

				// solo llama si teselia confirma, con nuestra sesión, que la petición es nuestra y reciente
				canjearLlamar(recibido.token, miDispositivo.current ?? undefined)
					.then(peticion => {
						// android sin la accesibilidad de Teselia: la llamada sale, pero NO se graba (Xiaomi y
						// otros la apagan solos). se avisa en vez de callar
						const sinGrabar = Platform.OS === 'android' && !servicioGrabacionVivo()
						enseña(
							sinGrabar
								? {
										texto: `Llamando a ${peticion.nombre} SIN GRABAR: activa la grabación en Más › Grabaciones`,
										error: true,
									}
								: { texto: `Llamando a ${peticion.nombre} (pedido desde el portátil)`, error: false },
						)
						if (sinGrabar)
							void Notifications.scheduleNotificationAsync({
								content: {
									title: 'Esta llamada NO se está grabando',
									body: 'El móvil ha parado la grabación de Teselia. Abre Más › Grabaciones y vuelve a activarla.',
								},
								trigger: null,
							}).catch(() => undefined)
						anotarAviso(`Llamando a ${peticion.nombre}`, false)
						return iniciarLlamada({
							clienteId: peticion.clienteId,
							telefono: peticion.telefono,
							nombre: peticion.nombre,
							origen: 'portatil',
							solicitudId: peticion.solicitudId,
						})
					})
					.catch((error: unknown) => {
						// 409: era para otro dispositivo de la misma cuenta
						if (error instanceof ApiError && error.status === 409) return
						enseña({
							texto: `No se ha podido llamar: ${
								error instanceof Error ? error.message : 'error desconocido'
							}`,
							error: true,
						})
						anotarAviso(
							`No se ha podido llamar: ${error instanceof Error ? error.message : 'error desconocido'}`,
							true,
						)
					})
			})
			.subscribe((estadoCanal, err) => fijarCanal(err ? `${estadoCanal}: ${err.message}` : estadoCanal))

		return () => {
			void supabase.removeChannel(canal)
		}
	}, [userId, escuchando])

	return (
		<>
			<HojaResultado />
			{aviso === null ? null : <AvisoFlotante aviso={aviso} />}
		</>
	)
}

// aviso que baja desde arriba (llamada pedida desde el portátil o error al llamar); no se toca
const AvisoFlotante = ({ aviso }: { aviso: Aviso }) => {
	const colores = useColores()
	const margen = useSafeAreaInsets()
	const sombra = useSombra('alta')
	const entrada = useRef(new Animated.Value(0)).current

	useEffect(() => {
		entrada.setValue(0)
		Animated.spring(entrada, { toValue: 1, useNativeDriver: true, friction: 8, tension: 70 }).start()
	}, [aviso, entrada])

	const error = aviso.error
	const fondo = error ? colores.tarjeta : colores.primario
	const color = error ? colores.texto : colores.sobrePrimario
	return (
		<View pointerEvents="none" style={[estilos.capa, { top: margen.top + ESPACIO.s }]}>
			<Animated.View
				accessibilityLiveRegion="polite"
				accessibilityRole={error ? 'alert' : undefined}
				style={[
					estilos.aviso,
					sombra,
					{
						backgroundColor: fondo,
						borderColor: error ? colores.peligro : colores.primario,
						borderLeftWidth: error ? 5 : 1,
						opacity: entrada,
						transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
					},
				]}
			>
				<View
					style={[estilos.icono, { backgroundColor: error ? colores.peligroSuave : colores.primarioPulsado }]}
				>
					<Ionicons
						name={error ? 'alert-circle' : 'call'}
						size={24}
						color={error ? colores.peligro : colores.sobrePrimario}
					/>
				</View>
				<View style={estilos.textos}>
					<Texto variante="fuerte" style={{ color: error ? colores.peligro : colores.sobrePrimario }}>
						{error ? 'No se ha podido llamar' : 'Llamada desde el portátil'}
					</Texto>
					<Texto style={{ color }}>{aviso.texto}</Texto>
				</View>
			</Animated.View>
		</View>
	)
}

const estilos = StyleSheet.create({
	capa: { position: 'absolute', left: ESPACIO.m, right: ESPACIO.m },
	aviso: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m - ESPACIO.xs,
		padding: ESPACIO.m,
		borderRadius: RADIO.m,
		borderWidth: 1,
	},
	icono: {
		width: 44,
		height: 44,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	textos: { flex: 1, gap: 2 },
})
