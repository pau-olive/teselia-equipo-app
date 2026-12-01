import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { tonoDeFase } from '@/clientes/fase'
import { fechaCorta, textoLegible } from '@/clientes/formato'
import { SelectorMios } from '@/clientes/selector-mios'
import { useClientesPaginados } from '@/clientes/use-clientes-paginados'
import { Campo, ESPACIO, Etiqueta, Lista, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'
import { Aparecer } from '@/ui/aparecer'
import { Esqueleto } from '@/ui/esqueleto-clientes'
import { Iniciales } from '@/ui/iniciales'

import type { ClienteResumenMovil } from '@/api/clientes'
import type { Href } from 'expo-router'

// espera a que se deje de escribir antes de buscar
const ESPERA_BUSQUEDA_MS = 400

// mientras llega la primera página se pintan tarjetas «fantasma» con la forma de la ficha
type Elemento = { tipo: 'cliente'; cliente: ClienteResumenMovil } | { tipo: 'esqueleto'; id: string }
const ESQUELETOS: Elemento[] = ['e1', 'e2', 'e3', 'e4'].map(id => ({ tipo: 'esqueleto', id }))

const Dato = ({ icono, children }: { icono: 'call-outline' | 'time-outline' | 'person-outline'; children: string }) => {
	const colores = useColores()
	return (
		<View style={estilos.dato}>
			<Ionicons name={icono} size={16} color={colores.textoSuave} />
			<Texto variante="pequeno" numberOfLines={2} style={estilos.flex}>
				{children}
			</Texto>
		</View>
	)
}

const FichaEnLista = ({ cliente, indice }: { cliente: ClienteResumenMovil; indice: number }) => {
	const colores = useColores()
	const fase = textoLegible(cliente.fase)
	const cuando = fechaCorta(cliente.ultimaActividad)
	return (
		<Aparecer retraso={Math.min(indice, 6) * 40}>
			<Tarjeta
				onPress={() => router.push(`/clientes/${encodeURIComponent(cliente.id)}` as Href)}
				accessibilityLabel={`Abrir ficha de ${cliente.nombre}`}
			>
				<View style={estilos.fila}>
					<Iniciales nombre={cliente.nombre} tamano={52} />
					<View style={estilos.textos}>
						<Texto variante="subtitulo" numberOfLines={1}>
							{cliente.nombre}
						</Texto>
						{fase === null ? null : <Etiqueta texto={fase} tono={tonoDeFase(cliente.faseCodigo)} punto />}
						<View style={estilos.datos}>
							{cliente.telefono === null ? null : (
								<Texto variante="fuerte" style={estilos.telefono}>
									{cliente.telefono}
								</Texto>
							)}
							{cliente.gestor === null ? null : <Dato icono="person-outline">{cliente.gestor}</Dato>}
							{cuando === '' ? null : <Dato icono="time-outline">{`Última actividad: ${cuando}`}</Dato>}
						</View>
					</View>
					<Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
				</View>
			</Tarjeta>
		</Aparecer>
	)
}

const FichaEsqueleto = () => (
	<Tarjeta variante="plana">
		<View style={estilos.fila}>
			<Esqueleto ancho={52} alto={52} radio={RADIO.total} />
			<View style={estilos.textos}>
				<Esqueleto ancho="70%" alto={22} />
				<Esqueleto ancho={110} alto={26} radio={RADIO.total} />
				<Esqueleto ancho="50%" alto={16} />
			</View>
		</View>
	</Tarjeta>
)

export default function Clientes() {
	const colores = useColores()
	const [texto, setTexto] = useState('')
	const [busqueda, setBusqueda] = useState('')
	const [mios, setMios] = useState(true)

	useEffect(() => {
		const espera = setTimeout(() => setBusqueda(texto.trim()), ESPERA_BUSQUEDA_MS)
		return () => clearTimeout(espera)
	}, [texto])

	const lista = useClientesPaginados(busqueda, mios)
	// primera carga sin datos: tarjetas fantasma en vez del círculo de carga (la cabecera con el
	// buscador sigue montada, así no se pierde el teclado al buscar)
	const conEsqueleto = lista.cargando && lista.datos.length === 0
	const buscando = (lista.cargando && !conEsqueleto) || texto.trim() !== busqueda
	const elementos: Elemento[] = conEsqueleto
		? ESQUELETOS
		: lista.datos.map(cliente => ({ tipo: 'cliente', cliente }))

	const vacio =
		busqueda !== ''
			? {
					titulo: 'Nadie coincide',
					texto: `No hay clientes que coincidan con «${busqueda}».`,
					icono: 'search-outline' as const,
				}
			: mios
				? {
						titulo: 'No tienes clientes asignados',
						texto: 'Pulsa «Todos» para ver los del equipo.',
						icono: 'person-outline' as const,
					}
				: { titulo: 'No hay clientes', icono: 'people-outline' as const }

	return (
		<Pantalla titulo="Clientes" scroll={false}>
			<Lista<Elemento>
				datos={elementos}
				cargando={false}
				error={conEsqueleto ? null : lista.error}
				recargando={lista.recargando}
				hayMas={!conEsqueleto && lista.hayMas}
				cargandoMas={lista.cargandoMas}
				onRecargar={lista.recargar}
				onCargarMas={lista.cargarMas}
				claveDe={e => (e.tipo === 'cliente' ? e.cliente.id : e.id)}
				renderItem={(e, indice) =>
					e.tipo === 'cliente' ? <FichaEnLista cliente={e.cliente} indice={indice} /> : <FichaEsqueleto />
				}
				vacio={vacio}
				cabecera={
					<View style={estilos.cabecera}>
						<Campo
							etiqueta="Buscar"
							icono="search"
							placeholder="Nombre, teléfono o email"
							value={texto}
							onChangeText={setTexto}
							autoCapitalize="none"
							autoCorrect={false}
							returnKeyType="search"
							clearButtonMode="while-editing"
						/>
						<SelectorMios mios={mios} onCambiar={setMios} />
						{buscando ? (
							<View style={estilos.estado} accessibilityLiveRegion="polite">
								<ActivityIndicator size="small" color={colores.primario} />
								<Texto variante="pequeno">Buscando…</Texto>
							</View>
						) : null}
					</View>
				}
			/>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	cabecera: { gap: ESPACIO.m, paddingBottom: ESPACIO.xs },
	estado: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	textos: { flex: 1, gap: ESPACIO.s - 2 },
	datos: { gap: 2 },
	telefono: { fontVariant: ['tabular-nums'] },
	dato: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs + 2 },
	flex: { flex: 1 },
})
