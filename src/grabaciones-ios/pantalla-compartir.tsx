import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import type { Href } from 'expo-router'
import { useShareIntent } from 'expo-share-intent'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { useSesion } from '@/auth/sesion'
import {
	LLAMADAS_A_ELEGIR,
	leerLlamadasRecientes,
	llamadaAutomatica,
} from '@/grabaciones-ios/almacen'
import { abrirNotas } from '@/grabaciones-ios/aviso'
import { esAudio, subirGrabacionIOS } from '@/grabaciones-ios/subir'
import { Boton, Cargando, EstadoVacio, ESPACIO, Pantalla, Tarjeta, Texto, useColores } from '@/ui'

import type { LlamadaReciente } from '@/grabaciones-ios/almacen'
import type { AudioCompartido } from '@/grabaciones-ios/subir'

type Estado =
	| { paso: 'esperando' }
	| { paso: 'elegir'; llamadas: LlamadaReciente[] }
	| { paso: 'subiendo'; llamada: LlamadaReciente }
	| { paso: 'hecho'; llamada: LlamadaReciente }
	| { paso: 'error'; mensaje: string; llamada: LlamadaReciente | null }

const OPCIONES = { resetOnBackground: false, disabled: Platform.OS !== 'ios' }

const hora = (iso: string): string => {
	const fecha = new Date(iso)
	if (Number.isNaN(fecha.getTime())) return ''
	return fecha.toLocaleString('es-ES', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
	})
}

// pantalla a la que llega el audio compartido con «Teselia» desde Notas (deep link de la extensión,
// ver app/+native-intent.ts): lo asocia solo a la última llamada (< 2 h) o deja elegir entre las 5 últimas
export const PantallaGrabacionCompartida = () => {
	const colores = useColores()
	const { estado: sesion } = useSesion()
	const { hasShareIntent, shareIntent, resetShareIntent, error: errorCompartir } = useShareIntent(OPCIONES)
	const [estado, setEstado] = useState<Estado>({ paso: 'esperando' })
	// path del audio ya tratado: evita subirlo dos veces si la pantalla se repinta
	const tratado = useRef<string | null>(null)

	const fichero = shareIntent.files?.[0]
	const audio = useMemo<AudioCompartido | null>(
		() =>
			hasShareIntent && fichero !== undefined
				? { path: fichero.path, fileName: fichero.fileName, mimeType: fichero.mimeType, size: fichero.size }
				: null,
		[hasShareIntent, fichero],
	)

	const subir = useCallback(
		async (llamada: LlamadaReciente, audioASubir: AudioCompartido) => {
			setEstado({ paso: 'subiendo', llamada })
			try {
				await subirGrabacionIOS(llamada.llamadaId, audioASubir)
				setEstado({ paso: 'hecho', llamada })
				resetShareIntent()
			} catch (e) {
				const mensaje = e instanceof ApiError ? e.message : 'No se ha podido guardar la grabación.'
				setEstado({ paso: 'error', mensaje, llamada })
			}
		},
		[resetShareIntent],
	)

	useEffect(() => {
		if (sesion !== 'dentro' || audio === null || tratado.current === audio.path) return
		tratado.current = audio.path
		if (!esAudio(audio)) {
			setEstado({ paso: 'error', mensaje: 'Eso no es un audio. Comparte la grabación desde Notas.', llamada: null })
			return
		}
		void leerLlamadasRecientes().then(llamadas => {
			const automatica = llamadaAutomatica(llamadas)
			if (automatica !== null) {
				void subir(automatica, audio)
				return
			}
			setEstado({ paso: 'elegir', llamadas: llamadas.slice(0, LLAMADAS_A_ELEGIR) })
		})
	}, [sesion, audio, subir])

	const salir = () => {
		resetShareIntent()
		router.replace('/')
	}

	if (sesion !== 'dentro') {
		return (
			<Pantalla titulo="Grabación">
				<EstadoVacio
					titulo="Entra en la app primero"
					texto="Después vuelve a compartir la grabación desde Notas."
				/>
				<Boton texto="Entrar" onPress={() => router.replace('/entrar')} />
			</Pantalla>
		)
	}

	if (estado.paso === 'esperando') {
		if (errorCompartir !== null && errorCompartir !== undefined) {
			return (
				<Pantalla titulo="Grabación">
					<EstadoVacio titulo="No ha llegado el audio" texto="Vuelve a compartirlo desde Notas." />
					<Boton texto="Abrir Notas" icono="document-text-outline" onPress={() => void abrirNotas()} />
				</Pantalla>
			)
		}
		return <Cargando />
	}

	if (estado.paso === 'subiendo') {
		return (
			<Pantalla titulo="Grabación">
				<Cargando texto={`Guardando la grabación de ${estado.llamada.cliente}…`} />
			</Pantalla>
		)
	}

	if (estado.paso === 'hecho') {
		return (
			<Pantalla titulo="Grabación">
				<View style={estilos.hecho}>
					<Ionicons name="checkmark-circle" size={72} color={colores.exito} />
					<Texto variante="titulo" style={estilos.centro}>
						Grabación guardada en la ficha de {estado.llamada.cliente}
					</Texto>
				</View>
				<Boton
					texto="Revisar la llamada"
					icono="sparkles-outline"
					onPress={() => router.replace(`/mas/revisiones/${estado.llamada.llamadaId}` as Href)}
				/>
				<Boton texto="Hecho" variante="secundario" icono="checkmark" onPress={salir} />
				<Boton texto="Volver a Notas" variante="secundario" onPress={() => void abrirNotas()} />
			</Pantalla>
		)
	}

	if (estado.paso === 'error') {
		const { llamada } = estado
		return (
			<Pantalla titulo="Grabación">
				<EstadoVacio titulo="No se ha guardado" texto={estado.mensaje} />
				{llamada !== null && audio !== null ? (
					<Boton texto="Reintentar" icono="refresh" onPress={() => void subir(llamada, audio)} />
				) : null}
				<Boton texto="Cerrar" variante="secundario" onPress={salir} />
			</Pantalla>
		)
	}

	// elegir: no hay llamada de las últimas 2 horas
	return (
		<Pantalla titulo="¿De qué llamada es?">
			{estado.llamadas.length === 0 ? (
				<EstadoVacio
					titulo="No hay llamadas hechas desde la app"
					texto="Llama desde la ficha del cliente con «Llamar» y luego comparte la grabación."
				/>
			) : (
				<>
					<Texto variante="suave">Toca la llamada a la que pertenece esta grabación.</Texto>
					{estado.llamadas.map(llamada => (
						<Tarjeta
							key={llamada.llamadaId}
							onPress={() => audio !== null && void subir(llamada, audio)}
							accessibilityLabel={`Llamada con ${llamada.cliente}`}
						>
							<Texto variante="subtitulo">{llamada.cliente}</Texto>
							<Texto variante="suave">{hora(llamada.inicio)}</Texto>
							{llamada.grabacionSubida !== null ? (
								<Texto variante="pequeno">Ya tiene una grabación</Texto>
							) : null}
						</Tarjeta>
					))}
				</>
			)}
			<Boton texto="Cancelar" variante="secundario" onPress={salir} />
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	hecho: { alignItems: 'center', gap: ESPACIO.m, paddingVertical: ESPACIO.xl },
	centro: { textAlign: 'center' },
})
