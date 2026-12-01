import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { conPuntos, formatearLugar, formatearPrecio, tienePrecio } from '@/activos/formato'
import { getActivos } from '@/api'
import { useListaPaginada } from '@/hooks/use-lista-paginada'
import { Campo, ESPACIO, Lista, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'
import { Esqueleto } from '@/ui/brillo'
import { ChipDato } from '@/ui/chip-dato'

import type { ActivoResumen } from '@/api'

// waits for the user to stop typing before searching
const ESPERA_BUSQUEDA_MS = 400

// tarjetas «fantasma» mientras llega la primera página (mismo hueco que las de verdad)
type Hueco = { id: string; hueco: true }
const HUECOS: Hueco[] = [0, 1, 2].map(i => ({ id: `hueco-${i}`, hueco: true }))
const esHueco = (x: ActivoResumen | Hueco): x is Hueco => 'hueco' in x

export default function Activos() {
	const router = useRouter()
	const [texto, setTexto] = useState('')
	const [busqueda, setBusqueda] = useState('')

	useEffect(() => {
		const t = setTimeout(() => setBusqueda(texto.trim()), ESPERA_BUSQUEDA_MS)
		return () => clearTimeout(t)
	}, [texto])

	const lista = useListaPaginada(
		p => getActivos({ ...p, q: busqueda === '' ? undefined : busqueda }),
		[busqueda],
	)
	// primera carga: esqueletos en vez de la ruedecita
	const esperando = lista.cargando && lista.datos.length === 0

	return (
		<Pantalla titulo="Activos" scroll={false}>
			<Lista<ActivoResumen | Hueco>
				{...lista}
				datos={esperando ? HUECOS : lista.datos}
				cargando={false}
				onRecargar={lista.recargar}
				onCargarMas={lista.cargarMas}
				claveDe={a => a.id}
				cabecera={
					<View style={estilos.cabecera}>
						<Campo
							etiqueta="Buscar"
							icono="search-outline"
							placeholder="Ciudad, calle o referencia"
							value={texto}
							onChangeText={setTexto}
							returnKeyType="search"
							onSubmitEditing={() => setBusqueda(texto.trim())}
							autoCorrect={false}
							clearButtonMode="while-editing"
						/>
						<Resumen
							total={lista.total}
							visible={!lista.cargando && lista.error === null && lista.total > 0}
							busqueda={busqueda}
						/>
					</View>
				}
				renderItem={a =>
					esHueco(a) ? (
						<TarjetaHueco />
					) : (
						<TarjetaActivo
							activo={a}
							onPress={() => router.push({ pathname: '/activos/[id]', params: { id: a.id } })}
						/>
					)
				}
				vacio={
					busqueda === ''
						? {
								titulo: 'No hay activos',
								texto: 'Cuando haya activos publicados aparecerán aquí.',
								icono: 'business-outline',
							}
						: {
								titulo: 'Sin resultados',
								texto: `No hay activos que coincidan con «${busqueda}». Prueba con otra ciudad o calle.`,
								icono: 'search-outline',
							}
				}
			/>
		</Pantalla>
	)
}

const Resumen = ({ total, visible, busqueda }: { total: number; visible: boolean; busqueda: string }) => {
	const colores = useColores()
	if (!visible) return null
	return (
		<View style={estilos.resumen}>
			<Ionicons name="business-outline" size={20} color={colores.primario} />
			<Texto variante="fuerte">{total === 1 ? '1 activo' : `${conPuntos(total)} activos`}</Texto>
			{busqueda === '' ? null : (
				<Texto variante="suave" numberOfLines={1} style={estilos.flex}>
					{`para «${busqueda}»`}
				</Texto>
			)}
		</View>
	)
}

// tarjeta de portal: foto grande redondeada, precio protagonista, título y chips de ciudad / tipo
const TarjetaActivo = ({ activo, onPress }: { activo: ActivoResumen; onPress: () => void }) => {
	const colores = useColores()
	const lugar = formatearLugar(activo.ciudad, activo.provincia)
	const precio = formatearPrecio(activo.precio)
	const conPrecio = tienePrecio(activo.precio)
	return (
		<Tarjeta
			onPress={onPress}
			style={estilos.tarjeta}
			accessibilityLabel={[activo.titulo, lugar, activo.tipo, precio].filter(Boolean).join(', ')}
		>
			<View style={[estilos.marco, { backgroundColor: colores.superficieSuave }]}>
				{activo.fotoUrl === null ? (
					<View style={[estilos.foto, estilos.sinFoto, { backgroundColor: colores.primarioSuave }]}>
						<View style={[estilos.medallon, { backgroundColor: colores.tarjeta }]}>
							<Ionicons name="business-outline" size={30} color={colores.primario} />
						</View>
						<Texto variante="pequeno">Sin foto</Texto>
					</View>
				) : (
					<Image
						source={{ uri: activo.fotoUrl }}
						style={estilos.foto}
						contentFit="cover"
						transition={250}
						recyclingKey={activo.id}
					/>
				)}
			</View>

			<View style={estilos.datos}>
				<View style={estilos.lineaPrecio}>
					{conPrecio ? (
						<Texto style={[estilos.precio, { color: colores.primario }]}>{precio}</Texto>
					) : (
						<Texto variante="fuerte" style={[estilos.sinPrecio, { color: colores.textoSuave }]}>
							{precio}
						</Texto>
					)}
					<Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
				</View>
				<Texto variante="subtitulo" numberOfLines={2}>
					{activo.titulo}
				</Texto>
				{lugar === null && activo.tipo === null ? null : (
					<View style={estilos.chips}>
						{lugar === null ? null : <ChipDato icono="location-outline" texto={lugar} />}
						{activo.tipo === null ? null : <ChipDato icono="home-outline" texto={activo.tipo} tono="marca" />}
					</View>
				)}
			</View>
		</Tarjeta>
	)
}

const TarjetaHueco = () => (
	<Tarjeta style={estilos.tarjeta}>
		<Esqueleto style={estilos.foto} radio={RADIO.m + 2} alto="auto" />
		<View style={estilos.datos}>
			<Esqueleto ancho="45%" alto={30} />
			<Esqueleto ancho="85%" alto={22} />
			<View style={estilos.chips}>
				<Esqueleto ancho={110} alto={32} radio={RADIO.total} />
				<Esqueleto ancho={80} alto={32} radio={RADIO.total} />
			</View>
		</View>
	</Tarjeta>
)

const estilos = StyleSheet.create({
	cabecera: { gap: ESPACIO.m, marginBottom: ESPACIO.xs },
	resumen: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	flex: { flex: 1 },
	// la tarjeta enmarca la foto con un borde fino de aire: foto redondeada dentro de tarjeta redondeada
	tarjeta: { padding: ESPACIO.s, gap: 0, borderRadius: RADIO.l, marginBottom: ESPACIO.xs },
	marco: { borderRadius: RADIO.m + 2, overflow: 'hidden' },
	foto: { width: '100%', aspectRatio: 4 / 3, borderRadius: RADIO.m + 2 },
	sinFoto: { alignItems: 'center', justifyContent: 'center', gap: ESPACIO.s },
	medallon: {
		width: 60,
		height: 60,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	datos: {
		paddingHorizontal: ESPACIO.s + ESPACIO.xs,
		paddingTop: ESPACIO.m,
		paddingBottom: ESPACIO.s + ESPACIO.xs,
		gap: ESPACIO.s,
	},
	lineaPrecio: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ESPACIO.s,
	},
	precio: {
		fontSize: 28,
		lineHeight: 34,
		fontWeight: '700',
		letterSpacing: -0.7,
		fontVariant: ['tabular-nums'],
		flexShrink: 1,
	},
	sinPrecio: { flexShrink: 1 },
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s, marginTop: ESPACIO.xs },
})
