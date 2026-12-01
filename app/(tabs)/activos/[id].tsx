import Ionicons from '@expo/vector-icons/Ionicons'
import { useLocalSearchParams } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { Alert, Linking, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'

import {
	formatearHabitaciones,
	formatearLugar,
	formatearPrecio,
	formatearPrecioMetro,
	formatearSuperficie,
	tienePrecio,
} from '@/activos/formato'
import { Galeria } from '@/activos/galeria'
import { getActivo } from '@/api'
import { ApiError } from '@/api/cliente'
import { SeccionInvestigacion } from '@/investigacion/SeccionInvestigacion'
import {
	Boton,
	ESPACIO,
	EstadoError,
	Etiqueta,
	Pantalla,
	RADIO,
	Seccion,
	Tarjeta,
	Texto,
	useColores,
} from '@/ui'
import { Esqueleto } from '@/ui/brillo'

import type { ActivoDetalle } from '@/api'
import type { ComponentProps } from 'react'

type NombreIcono = ComponentProps<typeof Ionicons>['name']

// la galería va a sangre: deshace el margen de <Pantalla>
const MARGEN_PANTALLA = ESPACIO.m + ESPACIO.xs
// cuánto sube la cabecera blanca sobre la foto
const SOLAPE = ESPACIO.l
// a partir de aquí la descripción se pliega con «Leer más»
const DESCRIPCION_LARGA = 320

export default function FichaActivo() {
	const { id } = useLocalSearchParams<{ id: string }>()
	const [activo, setActivo] = useState<ActivoDetalle | null>(null)
	const [error, setError] = useState<string | null>(null)

	const cargar = () => {
		setError(null)
		getActivo(id)
			.then(setActivo)
			.catch((e: unknown) =>
				setError(e instanceof ApiError ? e.message : 'No se ha podido cargar. Revisa la conexión.'),
			)
	}
	// eslint-disable-next-line react-hooks/exhaustive-deps
	useEffect(cargar, [id])

	if (error !== null)
		return (
			<Pantalla titulo="Activo" scroll={false}>
				<EstadoError mensaje={error} onReintentar={cargar} />
			</Pantalla>
		)
	if (activo === null) return <FichaCargando />

	return <Ficha activo={activo} />
}

const Ficha = ({ activo }: { activo: ActivoDetalle }) => {
	const colores = useColores()
	const lugar = formatearLugar(activo.ciudad, activo.provincia)
	const precio = formatearPrecio(activo.precio)
	const conPrecio = tienePrecio(activo.precio)
	const precioMetro = formatearPrecioMetro(activo.precio, activo.superficie)
	const direccion = [activo.direccion, lugar].filter(Boolean).join(', ')

	const verEnLaWeb = async () => {
		if (activo.urlWeb === null) return
		try {
			await WebBrowser.openBrowserAsync(activo.urlWeb)
		} catch {
			// fall back to the system browser
			Linking.openURL(activo.urlWeb).catch(() =>
				Alert.alert('No se ha podido abrir', 'Prueba otra vez en un momento.'),
			)
		}
	}

	const compartir = async () => {
		const lineas = [activo.titulo, [precio, lugar].filter(Boolean).join(' · ')]
		if (activo.urlWeb !== null) lineas.push(activo.urlWeb)
		try {
			await Share.share(
				// iOS uses `url` for the link preview; Android only reads `message`
				activo.urlWeb === null
					? { message: lineas.join('\n') }
					: { message: lineas.join('\n'), url: activo.urlWeb },
				{ dialogTitle: 'Compartir activo', subject: activo.titulo },
			)
		} catch {
			Alert.alert('No se ha podido compartir', 'Prueba otra vez en un momento.')
		}
	}

	return (
		<Pantalla titulo="Activo">
			<View style={estilos.sangre}>
				<Galeria fotos={activo.fotos} titulo={activo.titulo} />
			</View>

			{/* cabecera: sube sobre la foto como una hoja */}
			<Animated.View entering={FadeInDown.duration(320)} style={estilos.solape}>
				<Tarjeta relleno="amplio" style={estilos.cabecera}>
					<View style={estilos.etiquetas}>
						{activo.tipo === null ? null : <Etiqueta texto={activo.tipo} tono="marca" />}
						{activo.fotos.length > 0 ? (
							<Etiqueta texto={activo.fotos.length === 1 ? '1 foto' : `${activo.fotos.length} fotos`} />
						) : null}
					</View>

					<View style={estilos.bloquePrecio}>
						{conPrecio ? (
							<Texto
								variante="tituloGrande"
								style={[estilos.precio, { color: colores.primario }]}
								accessibilityLabel={`Precio: ${precio}`}
							>
								{precio}
							</Texto>
						) : (
							<Texto variante="subtitulo" style={{ color: colores.textoSuave }}>
								{precio}
							</Texto>
						)}
						{precioMetro === null ? null : <Texto variante="pequeno">{precioMetro}</Texto>}
					</View>

					<Texto variante="titulo" style={estilos.titulo} accessibilityRole="header">
						{activo.titulo}
					</Texto>

					{direccion === '' ? null : (
						<View style={estilos.fila}>
							<Ionicons name="location-outline" size={22} color={colores.primario} />
							<Texto variante="suave" style={estilos.flex}>
								{direccion}
							</Texto>
						</View>
					)}

					<View style={estilos.botones}>
						{activo.urlWeb === null ? null : (
							<Boton texto="Ver en la web" icono="globe-outline" onPress={() => void verEnLaWeb()} />
						)}
						<Boton
							texto="Compartir"
							icono="share-social-outline"
							variante={activo.urlWeb === null ? 'primario' : 'secundario'}
							onPress={() => void compartir()}
						/>
					</View>
				</Tarjeta>
			</Animated.View>

			<Animated.View entering={FadeIn.delay(120).duration(320)} style={estilos.secciones}>
				<Seccion titulo="Datos clave">
					<Tarjeta style={estilos.rejilla}>
						<Dato
							icono="resize-outline"
							etiqueta="Superficie"
							valor={formatearSuperficie(activo.superficie)}
						/>
						<Dato
							icono="bed-outline"
							etiqueta="Habitaciones"
							valor={formatearHabitaciones(activo.habitaciones)}
							derecha
						/>
						<Dato icono="pricetag-outline" etiqueta="Precio por m²" valor={precioMetro ?? '—'} abajo />
						<Dato
							icono="business-outline"
							etiqueta="Ciudad"
							valor={activo.ciudad ?? activo.provincia ?? '—'}
							derecha
							abajo
						/>
					</Tarjeta>
				</Seccion>

				<Descripcion texto={activo.descripcion} />

				<SeccionInvestigacion activoId={activo.id} />
			</Animated.View>
		</Pantalla>
	)
}

// celda de la rejilla 2 × 2 de datos clave; `derecha` / `abajo` dicen qué líneas de separación no lleva
const Dato = ({
	icono,
	etiqueta,
	valor,
	derecha = false,
	abajo = false,
}: {
	icono: NombreIcono
	etiqueta: string
	valor: string
	derecha?: boolean
	abajo?: boolean
}) => {
	const colores = useColores()
	const vacio = valor === '—'
	return (
		<View
			style={[
				estilos.dato,
				!derecha && { borderRightWidth: StyleSheet.hairlineWidth, borderRightColor: colores.borde },
				!abajo && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colores.borde },
			]}
			accessible
			accessibilityLabel={`${etiqueta}: ${vacio ? 'sin dato' : valor}`}
		>
			<View style={[estilos.iconoDato, { backgroundColor: colores.primarioSuave }]}>
				<Ionicons name={icono} size={20} color={colores.primario} />
			</View>
			<Texto variante="pequeno" numberOfLines={1}>
				{etiqueta}
			</Texto>
			<Texto
				variante="dato"
				style={[estilos.valor, vacio && { color: colores.textoSuave }]}
				numberOfLines={1}
				adjustsFontSizeToFit
				minimumFontScale={0.7}
			>
				{valor}
			</Texto>
		</View>
	)
}

const Descripcion = ({ texto }: { texto: string | null }) => {
	const colores = useColores()
	const [abierta, setAbierta] = useState(false)
	const limpio = texto?.trim() ?? ''
	const larga = limpio.length > DESCRIPCION_LARGA

	return (
		<Seccion titulo="Descripción">
			<Tarjeta relleno="amplio">
				{limpio === '' ? (
					<View style={estilos.fila}>
						<Ionicons name="document-text-outline" size={22} color={colores.textoSuave} />
						<Texto variante="suave" style={estilos.flex}>
							Este activo no tiene descripción.
						</Texto>
					</View>
				) : (
					<Texto style={estilos.descripcion} numberOfLines={larga && !abierta ? 6 : undefined}>
						{limpio}
					</Texto>
				)}
				{larga ? (
					<Pressable
						onPress={() => setAbierta(a => !a)}
						accessibilityRole="button"
						hitSlop={12}
						style={({ pressed }) => [estilos.leerMas, pressed && { opacity: 0.6 }]}
					>
						<Texto variante="enlace">{abierta ? 'Leer menos' : 'Leer más'}</Texto>
						<Ionicons name={abierta ? 'chevron-up' : 'chevron-down'} size={20} color={colores.primario} />
					</Pressable>
				) : null}
			</Tarjeta>
		</Seccion>
	)
}

// mismo dibujo que la ficha mientras llega: foto, hoja con precio y título, rejilla
const FichaCargando = () => {
	const { width } = useWindowDimensions()
	return (
		<Pantalla titulo="Activo">
			<View style={estilos.sangre} accessibilityLabel="Cargando activo" accessibilityRole="progressbar">
				<Esqueleto alto={Math.round((width * 3) / 4)} radio={0} />
			</View>
			<View style={estilos.solape}>
				<Tarjeta relleno="amplio" style={estilos.cabecera}>
					<Esqueleto ancho={90} alto={26} radio={RADIO.total} />
					<Esqueleto ancho="55%" alto={36} />
					<Esqueleto ancho="90%" alto={26} />
					<Esqueleto ancho="70%" alto={20} />
					<Esqueleto alto={56} />
				</Tarjeta>
			</View>
			<Tarjeta style={estilos.rejilla}>
				{[0, 1, 2, 3].map(i => (
					<View key={i} style={estilos.dato}>
						<Esqueleto ancho={36} alto={36} radio={RADIO.total} />
						<Esqueleto ancho="60%" alto={16} />
						<Esqueleto ancho="80%" alto={24} />
					</View>
				))}
			</Tarjeta>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	sangre: { marginHorizontal: -MARGEN_PANTALLA, marginTop: -MARGEN_PANTALLA },
	// el gap de <Pantalla> (16) + el solape sobre la foto
	solape: { marginTop: -(ESPACIO.m + SOLAPE) },
	cabecera: { borderRadius: RADIO.l, gap: ESPACIO.m },
	etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	bloquePrecio: { gap: 2 },
	precio: { fontVariant: ['tabular-nums'] },
	titulo: { fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
	fila: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.s },
	flex: { flex: 1 },
	botones: { gap: ESPACIO.s + 4, marginTop: ESPACIO.xs },
	secciones: { gap: ESPACIO.l },
	rejilla: { flexDirection: 'row', flexWrap: 'wrap', padding: 0, gap: 0, overflow: 'hidden' },
	dato: { width: '50%', padding: ESPACIO.m + ESPACIO.xs, gap: ESPACIO.xs + 2 },
	iconoDato: {
		width: 36,
		height: 36,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
		marginBottom: ESPACIO.xs,
	},
	valor: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
	descripcion: { lineHeight: 28 },
	leerMas: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs, alignSelf: 'flex-start' },
})
