import Ionicons from '@expo/vector-icons/Ionicons'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'

import { ApiError, enviarMensajeSoporte } from '@/api'
import { getIncidencia } from '@/api/soporte'
import { Aparece } from '@/components/soporte/aparece'
import { Burbuja, SeparadorDia } from '@/components/soporte/burbuja'
import { CajaEscribir } from '@/components/soporte/caja-escribir'
import { EsqueletoConversacion } from '@/components/soporte/esqueletos'
import { claveDia, diaCorto } from '@/components/soporte/fecha'
import { PildoraEstado } from '@/components/soporte/pildora-estado'
import { Aviso, ESPACIO, EstadoError, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'
import { Avatar } from '@/ui/avatar'

import type { MensajeSoporte } from '@/api'
import type { IncidenciaDetalle } from '@/api/soporte'

// while the conversation is on screen it refreshes itself every 20 s
const REFRESCO_MS = 20_000

// one row of the chat: the message plus how to draw it
type Elemento = { mensaje: MensajeSoporte; separador: string | null; primero: boolean; ultimo: boolean }

const mensajeDe = (e: unknown, porDefecto: string): string =>
	e instanceof ApiError ? e.message : porDefecto

export default function ConversacionSoporte() {
	const { id } = useLocalSearchParams<{ id: string }>()
	const colores = useColores()
	const alturaCabecera = useHeaderHeight()

	const [incidencia, setIncidencia] = useState<IncidenciaDetalle | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [texto, setTexto] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
	const lista = useRef<FlatList<Elemento>>(null)
	// drops a slow response that arrives after a newer one
	const turno = useRef(0)
	const hayDatos = useRef(false)

	const cargar = useCallback(
		async (silencioso: boolean) => {
			const miTurno = ++turno.current
			if (!silencioso) setError(null)
			try {
				const datos = await getIncidencia(id)
				if (miTurno !== turno.current) return
				hayDatos.current = true
				setIncidencia(datos)
				setError(null)
			} catch (e) {
				// a failed background refresh keeps what is on screen
				if (miTurno === turno.current && !silencioso) {
					setError(mensajeDe(e, 'No se ha podido cargar. Revisa la conexión.'))
				}
			}
		},
		[id],
	)

	// load on focus (also when coming back to the screen) and poll every 20 s while focused
	useFocusEffect(
		useCallback(() => {
			void cargar(hayDatos.current)
			const reloj = setInterval(() => void cargar(true), REFRESCO_MS)
			return () => clearInterval(reloj)
		}, [cargar]),
	)

	// keep the newest message in view when messages arrive
	const numMensajes = incidencia?.mensajes.length ?? 0
	useEffect(() => {
		if (numMensajes === 0) return
		const t = setTimeout(() => lista.current?.scrollToEnd({ animated: true }), 50)
		return () => clearTimeout(t)
	}, [numMensajes])

	const enviar = async () => {
		const limpio = texto.trim()
		if (limpio === '' || enviando) return
		setEnviando(true)
		setErrorEnvio(null)
		try {
			await enviarMensajeSoporte(id, limpio)
			setTexto('')
			await cargar(true)
		} catch (e) {
			setErrorEnvio(mensajeDe(e, 'No se ha podido enviar. Inténtalo de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	if (incidencia === null) {
		return (
			<Pantalla titulo="Incidencia" scroll={false}>
				{error === null ? (
					<EsqueletoConversacion />
				) : (
					<EstadoError mensaje={error} onReintentar={() => void cargar(false)} />
				)}
			</Pantalla>
		)
	}

	// day separators + runs of the same author (name on the first, avatar and tail on the last)
	const mensajes = incidencia.mensajes
	const elementos = mensajes.map((m, i): Elemento => {
		const anterior = mensajes[i - 1]
		const siguiente = mensajes[i + 1]
		const dia = claveDia(m.fecha)
		const nuevoDia = anterior === undefined || claveDia(anterior.fecha) !== dia
		const mismoAutor = (a: MensajeSoporte | undefined) =>
			a !== undefined && a.mio === m.mio && a.autor === m.autor && claveDia(a.fecha) === dia
		return {
			mensaje: m,
			separador: nuevoDia ? diaCorto(m.fecha) : null,
			primero: nuevoDia || !mismoAutor(anterior),
			ultimo: !mismoAutor(siguiente),
		}
	})

	const cabecera = (
		<Tarjeta relleno="amplio">
			<PildoraEstado estado={incidencia.estado} texto={incidencia.estadoTexto} />
			<Texto variante="titulo">{incidencia.asunto}</Texto>
			{typeof incidencia.asignadoA === 'string' && incidencia.asignadoA !== '' ? (
				<View style={estilos.responsable}>
					<Avatar nombre={incidencia.asignadoA} tamano={32} />
					<Texto variante="suave" style={estilos.flex}>
						Lo lleva <Texto variante="fuerte">{incidencia.asignadoA}</Texto>
					</Texto>
				</View>
			) : incidencia.asignadoA === null && incidencia.estado === 'abierta' ? (
				<View style={estilos.responsable}>
					<Ionicons name="hourglass-outline" size={20} color={colores.aviso} />
					<Texto variante="suave" style={estilos.flex}>
						Esperando a que alguien de soporte la coja
					</Texto>
				</View>
			) : null}
		</Tarjeta>
	)

	return (
		<Pantalla titulo="Incidencia" scroll={false}>
			<KeyboardAvoidingView
				style={estilos.flex}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				keyboardVerticalOffset={alturaCabecera}
			>
				<FlatList
					ref={lista}
					data={elementos}
					keyExtractor={e => e.mensaje.id}
					renderItem={({ item }) => (
						<Aparece>
							{item.separador === null ? null : <SeparadorDia texto={item.separador} />}
							<Burbuja mensaje={item.mensaje} primero={item.primero} ultimo={item.ultimo} />
						</Aparece>
					)}
					style={[estilos.flex, { backgroundColor: colores.fondo }]}
					contentContainerStyle={estilos.mensajes}
					keyboardShouldPersistTaps="handled"
					ListHeaderComponent={cabecera}
					ListEmptyComponent={
						<View style={estilos.vacio}>
							<View style={[estilos.medallon, { backgroundColor: colores.primarioSuave }]}>
								<Ionicons name="chatbubble-ellipses-outline" size={32} color={colores.primario} />
							</View>
							<Texto variante="subtitulo" style={estilos.centrado}>
								Todavía no hay mensajes
							</Texto>
							<Texto variante="suave" style={estilos.centrado}>
								Escribe abajo y te contestamos aquí.
							</Texto>
						</View>
					}
				/>

				{errorEnvio === null ? null : (
					<View style={[estilos.errorEnvio, { backgroundColor: colores.fondo }]}>
						<Aviso tono="error">{errorEnvio}</Aviso>
					</View>
				)}

				<CajaEscribir valor={texto} onCambiar={setTexto} onEnviar={() => void enviar()} enviando={enviando} />
			</KeyboardAvoidingView>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	mensajes: {
		paddingHorizontal: ESPACIO.m,
		paddingTop: ESPACIO.m,
		paddingBottom: ESPACIO.l,
		flexGrow: 1,
	},
	responsable: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s + 2 },
	vacio: { alignItems: 'center', gap: ESPACIO.s, paddingTop: ESPACIO.xl, paddingHorizontal: ESPACIO.l },
	medallon: {
		width: 72,
		height: 72,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: ESPACIO.s,
	},
	centrado: { textAlign: 'center' },
	errorEnvio: { paddingHorizontal: ESPACIO.m, paddingBottom: ESPACIO.s },
})
