import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'

import { getClientes } from '@/api'
import { ALTO_TOQUE, Campo, ESPACIO, Fila, RADIO, Seccion, Tarjeta, Texto, useColores } from '@/ui'

import type { ClienteResumen } from '@/api'

export type ClienteElegido = { id: string; nombre: string }

type Props = {
	cliente: ClienteElegido | null
	onElegir: (cliente: ClienteElegido | null) => void
	// editing: the api cannot change the linked client, so it is shown read-only
	soloLectura?: boolean
}

const ESPERA_MS = 350

const iniciales = (nombre: string): string =>
	nombre
		.split(/\s+/)
		.filter(p => p !== '')
		.slice(0, 2)
		.map(p => p.charAt(0).toUpperCase())
		.join('')

export const SelectorCliente = ({ cliente, onElegir, soloLectura = false }: Props) => {
	const colores = useColores()
	const [busqueda, setBusqueda] = useState('')
	const [resultados, setResultados] = useState<ClienteResumen[]>([])
	const [buscando, setBuscando] = useState(false)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const q = busqueda.trim()
		if (q.length < 2) {
			setResultados([])
			setBuscando(false)
			return
		}
		let vigente = true
		setBuscando(true)
		const temporizador = setTimeout(() => {
			getClientes({ q, limit: 8 })
				.then(res => {
					if (!vigente) return
					setResultados(res.items)
					setError(null)
				})
				.catch((e: Error) => {
					if (vigente) setError(e.message)
				})
				.finally(() => {
					if (vigente) setBuscando(false)
				})
		}, ESPERA_MS)
		return () => {
			vigente = false
			clearTimeout(temporizador)
		}
	}, [busqueda])

	if (cliente !== null) {
		return (
			<Seccion titulo="Cliente">
				<View style={[estilos.elegido, { backgroundColor: colores.tarjeta, borderColor: colores.borde }]}>
					<View style={[estilos.avatar, { backgroundColor: colores.primarioSuave }]}>
						<Texto variante="fuerte" style={{ color: colores.primario }}>
							{iniciales(cliente.nombre) || '?'}
						</Texto>
					</View>
					<View style={estilos.textos}>
						<Texto variante="fuerte" numberOfLines={1}>
							{cliente.nombre}
						</Texto>
						{soloLectura ? (
							<Texto variante="pequeno">El cliente de una tarea no se puede cambiar</Texto>
						) : null}
					</View>
					{soloLectura ? (
						<Ionicons name="lock-closed-outline" size={20} color={colores.textoSuave} style={estilos.candado} />
					) : (
						<Pressable
							onPress={() => onElegir(null)}
							accessibilityRole="button"
							accessibilityLabel="Quitar cliente"
							hitSlop={8}
							style={({ pressed }) => [
								estilos.quitar,
								pressed && { backgroundColor: colores.superficieSuave },
							]}
						>
							<Ionicons name="close" size={24} color={colores.textoSuave} />
						</Pressable>
					)}
				</View>
			</Seccion>
		)
	}

	if (soloLectura) return null

	const sinResultados = !buscando && error === null && busqueda.trim().length >= 2 && resultados.length === 0

	return (
		<Seccion titulo="Cliente">
			<Campo
				etiqueta="Busca un cliente (opcional)"
				placeholder="Escribe el nombre"
				icono="search"
				value={busqueda}
				onChangeText={setBusqueda}
				autoCorrect={false}
				returnKeyType="search"
				error={error}
			/>
			{buscando ? (
				<View style={estilos.buscando}>
					<ActivityIndicator color={colores.primario} />
					<Texto variante="pequeno">Buscando…</Texto>
				</View>
			) : null}
			{sinResultados ? (
				<View style={estilos.buscando}>
					<Ionicons name="person-outline" size={20} color={colores.textoSuave} />
					<Texto variante="suave">No hay clientes con ese nombre</Texto>
				</View>
			) : null}
			{resultados.length === 0 ? null : (
				<Tarjeta style={estilos.grupo}>
					{resultados.map((c, i) => (
						<Fila
							key={c.id}
							titulo={c.nombre}
							subtitulo={c.telefono ?? undefined}
							icono="person"
							ultima={i === resultados.length - 1}
							onPress={() => {
								onElegir({ id: c.id, nombre: c.nombre })
								setBusqueda('')
								setResultados([])
							}}
						/>
					))}
				</Tarjeta>
			)}
		</Seccion>
	)
}

const estilos = StyleSheet.create({
	elegido: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m - ESPACIO.xs,
		minHeight: ALTO_TOQUE + 8,
		borderWidth: 1,
		borderRadius: RADIO.m,
		paddingLeft: ESPACIO.m - ESPACIO.xs,
		paddingVertical: ESPACIO.s,
	},
	avatar: {
		width: 44,
		height: 44,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	textos: { flex: 1, gap: 2 },
	candado: { marginRight: ESPACIO.m },
	quitar: {
		width: ALTO_TOQUE,
		height: ALTO_TOQUE,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	buscando: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s, paddingHorizontal: ESPACIO.xs },
	grupo: { padding: 0, gap: 0, overflow: 'hidden' },
})
