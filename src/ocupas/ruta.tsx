import Ionicons from '@expo/vector-icons/Ionicons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api'
import { getRutaOcupas } from '@/api/ocupas'
import { estadoMasAvanzado } from '@/ocupas/estados'
import { FilaEstadoOcupacion } from '@/ocupas/marcas'
import { Aviso, Boton, ESPACIO, EstadoError, EstadoVacio, Etiqueta, RADIO, Tarjeta, Texto, useColores } from '@/ui'
import { Aparecer } from '@/ui/aparecer'
import { Bolita } from '@/ui/bolita'
import { Esqueleto } from '@/ui/esqueleto-clientes'

import type { MarcaActivo, Parada, RutaDelDia } from '@/api/ocupas'
import type { Href } from 'expo-router'
import type { ReactNode } from 'react'

// textos de la web (es.json rutas.modos / rutas.estados)
const MODOS: Record<string, string> = { driving: 'Coche', walking: 'A pie' }
const ESTADOS_RUTA: Record<string, string> = { borrador: 'Borrador', planificada: 'Planificada', hecha: 'Hecha' }

type Punto = { lat: number; lng: number }

// la app recuerda la última ruta abierta y se la pide al servidor (como rutaParaReabrir de la web)
const CLAVE_ULTIMA_RUTA = 'ocupas:ultimaRuta'

// formatKm / formatDuration de la web (src/components/rutas/format.ts)
const formatoKm = (metros: number | null): string | null =>
	metros === null ? null : `${(metros / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} km`
const formatoDuracion = (segundos: number | null): string | null => {
	if (segundos === null) return null
	const minutos = Math.round(segundos / 60)
	const horas = Math.floor(minutos / 60)
	return horas > 0 ? `${horas} h ${minutos % 60} min` : `${minutos % 60} min`
}

// enlaces de Google Maps con varias paradas (buildGoogleMapsRouteUrls de la web): un enlace
// admite 9 paradas intermedias; si hay más, tramos encadenados. Sin origen, Google sale desde
// la ubicación del móvil.
const MAX_PARADAS_INTERMEDIAS = 9
const punto = (p: Punto): string => `${Number(p.lat.toFixed(6))},${Number(p.lng.toFixed(6))}`
const tramo = (origen: Punto | null, intermedias: Punto[], destino: Punto, modo: string): string => {
	let url = 'https://www.google.com/maps/dir/?api=1'
	if (origen !== null) url += `&origin=${punto(origen)}`
	url += `&destination=${punto(destino)}`
	if (intermedias.length > 0) url += `&waypoints=${encodeURIComponent(intermedias.map(punto).join('|'))}`
	return `${url}&travelmode=${modo}`
}
const enlacesGoogleMaps = (paradas: Punto[], modo: string): string[] => {
	if (paradas.length === 0) return []
	const urls: string[] = []
	const fin = Math.min(MAX_PARADAS_INTERMEDIAS, paradas.length - 1)
	const destino = paradas[fin]
	if (destino === undefined) return []
	urls.push(tramo(null, paradas.slice(0, fin), destino, modo))
	for (let inicio = fin; inicio < paradas.length - 1; inicio += MAX_PARADAS_INTERMEDIAS + 1) {
		const hasta = Math.min(inicio + MAX_PARADAS_INTERMEDIAS + 1, paradas.length - 1)
		const desde = paradas[inicio]
		const llegada = paradas[hasta]
		if (desde === undefined || llegada === undefined) break
		urls.push(tramo(desde, paradas.slice(inicio + 1, hasta), llegada, modo))
	}
	return urls
}

const conCoordenadas = (p: Parada): p is Parada & Punto => p.lat !== null && p.lng !== null

const abrirEnlace = (url: string) => {
	Linking.openURL(url).catch(() =>
		Alert.alert('No se ha podido abrir Google Maps', 'Comprueba que tienes una app de mapas o un navegador.'),
	)
}

const TarjetaParada = ({
	parada,
	numero,
	indice,
	onMarcas,
}: {
	parada: Parada
	numero: number | null
	indice: number
	onMarcas: (activoId: string, marcas: MarcaActivo[]) => void
}) => {
	const colores = useColores()
	const bolita = estadoMasAvanzado(parada.marcas, parada.fase)
	const direccion = [parada.direccion, parada.ciudad].filter(Boolean).join(', ')
	return (
		<Aparecer retraso={Math.min(indice, 6) * 40}>
			<Tarjeta>
				<View style={estilos.parada}>
					<View style={[estilos.foto, { backgroundColor: colores.superficieSuave }]}>
						{parada.fotoUrl === null ? (
							<Ionicons name="home-outline" size={30} color={colores.textoSuave} />
						) : (
							<Image
								source={{ uri: parada.fotoUrl }}
								style={StyleSheet.absoluteFill}
								contentFit="cover"
								transition={200}
								accessibilityIgnoresInvertColors
							/>
						)}
						<View
							style={[
								estilos.numero,
								{ backgroundColor: numero === null ? colores.textoSuave : colores.exito },
							]}
						>
							<Texto variante="dato" style={[estilos.numeroTexto, { color: colores.sobrePrimario }]}>
								{numero ?? '·'}
							</Texto>
						</View>
						{bolita === null ? null : (
							<Bolita color={bolita.color} borde={bolita.borde} tamano={18} style={estilos.bolita} />
						)}
					</View>
					<View style={estilos.textos}>
						<Texto variante="subtitulo" numberOfLines={2}>
							{parada.titulo === '' ? 'Activo sin título' : parada.titulo}
						</Texto>
						{direccion === '' ? null : (
							<Texto variante="suave" numberOfLines={2}>
								{direccion}
							</Texto>
						)}
						{conCoordenadas(parada) ? null : <Etiqueta texto="Sin ubicación precisa" tono="aviso" />}
					</View>
				</View>

				<FilaEstadoOcupacion activoId={parada.activoId} marcas={parada.marcas} onCambio={onMarcas} />

				<View style={estilos.enlaces}>
					<Pressable
						onPress={() => router.push({ pathname: '/activos/[id]', params: { id: parada.activoId } })}
						accessibilityRole="link"
						hitSlop={8}
						style={({ pressed }) => [estilos.enlace, pressed && { opacity: 0.6 }]}
					>
						<Ionicons name="open-outline" size={18} color={colores.primario} />
						<Texto variante="enlace">Ver ficha</Texto>
					</Pressable>
					<Pressable
						onPress={() =>
							router.push({
								pathname: '/mas/ocupas/nuevo',
								params: { activoId: parada.activoId, activoTitulo: parada.titulo },
							} as unknown as Href)
						}
						accessibilityRole="button"
						hitSlop={8}
						style={({ pressed }) => [estilos.enlace, pressed && { opacity: 0.6 }]}
					>
						<Ionicons name="add" size={20} color={colores.primario} />
						<Texto variante="enlace">Registrar ocupa</Texto>
					</Pressable>
				</View>
			</Tarjeta>
		</Aparecer>
	)
}

const EsqueletoRuta = () => (
	<View style={estilos.huecos}>
		<Tarjeta variante="plana" relleno="amplio">
			<Esqueleto ancho="60%" alto={26} />
			<Esqueleto ancho="45%" alto={16} />
			<Esqueleto alto={56} />
		</Tarjeta>
		{['a', 'b', 'c'].map(k => (
			<Tarjeta key={k} variante="plana">
				<View style={estilos.parada}>
					<Esqueleto ancho={88} alto={72} radio={RADIO.s + 2} />
					<View style={estilos.textos}>
						<Esqueleto ancho="80%" alto={22} />
						<Esqueleto ancho="55%" alto={16} />
					</View>
				</View>
				<Esqueleto alto={52} />
			</Tarjeta>
		))}
	</View>
)

// Ocupas › Ruta (ruta-panel de la web, sin el mapa): la ruta de hoy con sus paradas en orden,
// el estado de ocupación de cada activo y el enlace a Google Maps
export const RutaOcupas = ({ cabecera }: { cabecera: ReactNode }) => {
	const colores = useColores()
	const [datos, setDatos] = useState<RutaDelDia | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [noDisponible, setNoDisponible] = useState(false)
	const [recargando, setRecargando] = useState(false)

	const cargar = useCallback((esRecarga = false) => {
		if (esRecarga) setRecargando(true)
		setError(null)
		AsyncStorage.getItem(CLAVE_ULTIMA_RUTA)
			.catch(() => null)
			.then(ultima => getRutaOcupas(ultima))
			.then(r => {
				if (r.ruta !== null) void AsyncStorage.setItem(CLAVE_ULTIMA_RUTA, r.ruta.id).catch(() => undefined)
				setDatos(r)
				setNoDisponible(false)
			})
			.catch((e: unknown) => {
				if (e instanceof ApiError && e.status === 404) setNoDisponible(true)
				else setError(e instanceof ApiError ? e.message : 'No se ha podido cargar. Revisa la conexión.')
			})
			.finally(() => setRecargando(false))
	}, [])

	useEffect(() => cargar(), [cargar])

	const cambiarMarcas = (activoId: string, marcas: MarcaActivo[]) =>
		setDatos(d =>
			d === null ? d : { ...d, paradas: d.paradas.map(p => (p.activoId === activoId ? { ...p, marcas } : p)) },
		)

	let cuerpo: ReactNode
	if (noDisponible) {
		cuerpo = (
			<EstadoVacio
				titulo="La ruta aún no está disponible en la app"
				texto="Mientras tanto la tienes en la web, en Ocupas › Ruta."
				icono="map-outline"
			/>
		)
	} else if (datos === null && error !== null) {
		cuerpo = <EstadoError mensaje={error} onReintentar={() => cargar()} />
	} else if (datos === null) {
		cuerpo = <EsqueletoRuta />
	} else if (datos.ruta === null) {
		cuerpo = (
			<EstadoVacio
				titulo="Ninguna ruta abierta"
				texto="Crea una ruta o abre una del historial en la web. Si añades un activo desde el mapa sin ruta abierta, irá a tu ruta de hoy."
				icono="git-branch-outline"
			/>
		)
	} else {
		const { ruta, paradas } = datos
		const conUbicacion = paradas.filter(conCoordenadas)
		const sinUbicacion = paradas.length - conUbicacion.length
		const modo = ruta.modo === 'walking' ? 'walking' : 'driving'
		const enlaces = enlacesGoogleMaps(conUbicacion, modo)
		const numeros = new Map(conUbicacion.map((p, i) => [p.activoId, i + 1]))
		const linea = [
			ruta.fecha,
			ruta.modo === null ? null : (MODOS[ruta.modo] ?? ruta.modo),
			ruta.estado === null ? null : (ESTADOS_RUTA[ruta.estado] ?? ruta.estado),
		]
			.filter(Boolean)
			.join(' · ')
		const km = formatoKm(ruta.distanciaM)
		const tiempo = formatoDuracion(ruta.duracionS)
		const cuantas =
			paradas.length === 0 ? 'Sin paradas' : paradas.length === 1 ? '1 parada' : `${paradas.length} paradas`
		cuerpo = (
			<View style={estilos.huecos}>
				<Aparecer>
					<Tarjeta relleno="amplio">
						<View style={estilos.resumen}>
							<View style={[estilos.iconoRuta, { backgroundColor: colores.primarioSuave }]}>
								<Ionicons name="git-branch-outline" size={26} color={colores.primario} />
							</View>
							<View style={estilos.textos}>
								<Texto variante="titulo" numberOfLines={2} accessibilityRole="header">
									{ruta.nombre}
								</Texto>
								{linea === '' ? null : <Texto variante="suave">{linea}</Texto>}
							</View>
						</View>
						<Etiqueta texto={cuantas} tono="marca" />
						{km === null && tiempo === null ? null : (
							<View style={estilos.totales}>
								<View style={[estilos.total, { borderColor: colores.borde }]}>
									<Texto variante="pequeno">Distancia</Texto>
									<Texto variante="dato">{km ?? '—'}</Texto>
								</View>
								<View style={[estilos.total, { borderColor: colores.borde }]}>
									<Texto variante="pequeno">Tiempo</Texto>
									<Texto variante="dato">{tiempo ?? '—'}</Texto>
								</View>
							</View>
						)}
						{enlaces.length === 1 && enlaces[0] !== undefined ? (
							<Boton texto="Abrir en Google Maps" icono="navigate" onPress={() => abrirEnlace(enlaces[0] ?? '')} />
						) : enlaces.length > 1 ? (
							<View style={estilos.tramos}>
								<Texto variante="pequeno">
									Google Maps admite 9 paradas por enlace: la ruta se abre en tramos encadenados.
								</Texto>
								{enlaces.map((url, i) => (
									<Boton
										key={url}
										texto={`Tramo ${i + 1}`}
										icono="navigate"
										variante={i === 0 ? 'primario' : 'secundario'}
										onPress={() => abrirEnlace(url)}
									/>
								))}
							</View>
						) : null}
						{enlaces.length > 0 ? (
							<Texto variante="pequeno">Google Maps saldrá desde tu ubicación actual.</Texto>
						) : null}
					</Tarjeta>
				</Aparecer>

				{sinUbicacion > 0 ? (
					<Aviso tono="aviso">
						{sinUbicacion === 1
							? '1 parada no tiene ubicación precisa (solo el centro del municipio) y queda fuera del orden, del mapa y de Google Maps'
							: `${sinUbicacion} paradas no tienen ubicación precisa (solo el centro del municipio) y quedan fuera del orden, del mapa y de Google Maps`}
					</Aviso>
				) : null}

				{paradas.length === 0 ? (
					<EstadoVacio
						titulo="Aún no hay paradas"
						texto="Añádelas desde el mapa de la web («Añadir a ruta»)."
						icono="location-outline"
					/>
				) : (
					paradas.map((p, i) => (
						<TarjetaParada
							key={p.activoId}
							parada={p}
							numero={numeros.get(p.activoId) ?? null}
							indice={i}
							onMarcas={cambiarMarcas}
						/>
					))
				)}
			</View>
		)
	}

	return (
		<ScrollView
			style={[estilos.flex, { backgroundColor: colores.fondo }]}
			contentContainerStyle={estilos.contenido}
			contentInsetAdjustmentBehavior="automatic"
			refreshControl={
				<RefreshControl
					refreshing={recargando}
					onRefresh={() => cargar(true)}
					tintColor={colores.primario}
					colors={[colores.primario]}
					progressBackgroundColor={colores.tarjeta}
				/>
			}
		>
			{cabecera}
			{cuerpo}
		</ScrollView>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	contenido: {
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m,
		paddingBottom: ESPACIO.xxl,
		gap: ESPACIO.m,
		flexGrow: 1,
	},
	huecos: { gap: ESPACIO.m - ESPACIO.xs },
	resumen: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	iconoRuta: { width: 52, height: 52, borderRadius: RADIO.m, alignItems: 'center', justifyContent: 'center' },
	textos: { flex: 1, gap: ESPACIO.xs },
	tramos: { gap: ESPACIO.s },
	totales: { flexDirection: 'row', gap: ESPACIO.s },
	total: { flex: 1, borderWidth: 1, borderRadius: RADIO.s + 2, padding: ESPACIO.s + 4, gap: 2 },
	parada: { flexDirection: 'row', gap: ESPACIO.m, alignItems: 'flex-start' },
	foto: {
		width: 88,
		height: 72,
		borderRadius: RADIO.s + 2,
		overflow: 'hidden',
		alignItems: 'center',
		justifyContent: 'center',
	},
	numero: {
		position: 'absolute',
		left: 4,
		top: 4,
		minWidth: 26,
		height: 26,
		paddingHorizontal: 6,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	numeroTexto: { fontSize: 14, lineHeight: 18, fontWeight: '700' },
	bolita: { position: 'absolute', right: 4, top: 4 },
	enlaces: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.l, paddingTop: ESPACIO.xs },
	enlace: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs, minHeight: 44 },
})
