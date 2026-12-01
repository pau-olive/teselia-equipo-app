import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Animated, Pressable, RefreshControl, SectionList, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api'
import { getAgenda } from '@/api/calendario'
import { EsqueletoAgenda } from '@/calendario/esqueleto'
import { ANCHO_CARRIL, ANCHO_HORA, FilaEvento } from '@/calendario/evento'
import { diaDe, hoyMadrid, mesYAnio, nombreDelDia, sumarDias } from '@/calendario/fechas'
import { TiraSemanas } from '@/calendario/tira-semanas'
import {
	ALTO_TOQUE,
	Aviso,
	Boton,
	ESPACIO,
	Etiqueta,
	EstadoError,
	Pantalla,
	RADIO,
	TAMANO,
	Texto,
	useColores,
	useSombra,
} from '@/ui'

import type { EventoAgenda, TipoEvento } from '@/api/calendario'
import type { Href } from 'expo-router'

// the agenda opens on «today and the next days» and grows a week at a time
const DIAS_INICIALES = 7
const DIAS_MAS = 7
// the server accepts up to 62 days per request
const DIAS_MAXIMO = 56

type Seccion = { dia: string; data: EventoAgenda[] }

// «noviembre de 2026» → «Noviembre de 2026» (textTransform capitalize would also raise the «De»)
const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1)

const mensajeDe = (e: unknown): string =>
	e instanceof ApiError ? e.message : 'No se ha podido cargar. Revisa la conexión.'

export default function Calendario() {
	const colores = useColores()
	const sombra = useSombra('suave')
	const hoy = hoyMadrid()
	const [inicio, setInicio] = useState(hoy)
	const [dias, setDias] = useState(DIAS_INICIALES)
	const [eventos, setEventos] = useState<EventoAgenda[] | null>(null)
	const [cargando, setCargando] = useState(true)
	const [recargando, setRecargando] = useState(false)
	const [error, setError] = useState<string | null>(null)
	// drops answers of an older range that arrive after a newer one
	const turno = useRef(0)
	const listaRef = useRef<SectionList<EventoAgenda, Seccion>>(null)

	const fin = sumarDias(inicio, dias - 1)

	const cargar = useCallback(
		async (esRecarga: boolean) => {
			const miTurno = ++turno.current
			if (esRecarga) setRecargando(true)
			else setCargando(true)
			setError(null)
			try {
				const items = await getAgenda(inicio, fin)
				if (miTurno === turno.current) setEventos(items)
			} catch (e) {
				if (miTurno === turno.current) setError(mensajeDe(e))
			} finally {
				if (miTurno === turno.current) {
					setCargando(false)
					setRecargando(false)
				}
			}
		},
		[inicio, fin],
	)

	useEffect(() => {
		void cargar(false)
	}, [cargar])

	// coming back to the tab (e.g. after creating a task) refreshes quietly
	// (through a ref: useFocusEffect re-runs whenever its callback changes, not only on focus)
	const cargarRef = useRef(cargar)
	useEffect(() => {
		cargarRef.current = cargar
	}, [cargar])
	const primeraVez = useRef(true)
	useFocusEffect(
		useCallback(() => {
			if (primeraVez.current) {
				primeraVez.current = false
				return
			}
			void cargarRef.current(true)
		}, []),
	)

	const elegirDia = (dia: string) => {
		if (dia === inicio) return
		// another day: do not flash the old days' events while the new ones load
		setEventos(null)
		setDias(DIAS_INICIALES)
		setInicio(dia)
		listaRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false })
	}

	// one section per day with something, plus the first day always (so «Hoy» says «nada»)
	const secciones = useMemo<Seccion[]>(() => {
		const porDia = new Map<string, EventoAgenda[]>()
		for (const evento of eventos ?? []) {
			const dia = diaDe(evento.inicio)
			if (dia === null || dia < inicio || dia > fin) continue
			const lista = porDia.get(dia) ?? []
			lista.push(evento)
			porDia.set(dia, lista)
		}
		if (!porDia.has(inicio)) porDia.set(inicio, [])
		return [...porDia.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([dia, data]) => ({ dia, data }))
	}, [eventos, inicio, fin])

	const conEventos = useMemo(
		() => new Set(secciones.filter(s => s.data.length > 0).map(s => s.dia)),
		[secciones],
	)
	const tiposPorDia = useMemo(
		() =>
			new Map<string, TipoEvento[]>(
				secciones.filter(s => s.data.length > 0).map(s => [s.dia, [...new Set(s.data.map(e => e.tipo))]]),
			),
		[secciones],
	)

	// soft fade-in whenever a new list of days replaces the skeleton
	const aparicion = useRef(new Animated.Value(0)).current
	const hayEventos = eventos !== null
	useEffect(() => {
		if (!hayEventos) {
			aparicion.setValue(0)
			return
		}
		Animated.timing(aparicion, { toValue: 1, duration: 220, useNativeDriver: true }).start()
	}, [hayEventos, aparicion])

	const abrirCliente = (clienteId: string) => router.push(`/clientes/${encodeURIComponent(clienteId)}` as Href)

	let cuerpo
	if (eventos === null && cargando) cuerpo = <EsqueletoAgenda />
	else if (eventos === null && error !== null)
		cuerpo = <EstadoError mensaje={error} onReintentar={() => void cargar(false)} />
	else
		cuerpo = (
			<Animated.View
				style={[
					estilos.agenda,
					{
						opacity: aparicion,
						transform: [{ translateY: aparicion.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
					},
				]}
			>
				<SectionList
					ref={listaRef}
					sections={secciones}
					keyExtractor={e => `${e.tipo}-${e.id}`}
					stickySectionHeadersEnabled={false}
					contentContainerStyle={estilos.contenido}
					style={{ backgroundColor: colores.fondo }}
					renderSectionHeader={({ section }) => {
						const nombre = nombreDelDia(section.dia, hoy)
						const esHoy = section.dia === hoy
						const n = section.data.length
						return (
							<View style={estilos.cabeceraDia} accessibilityRole="header">
								<View style={estilos.nombreDia}>
									<Texto variante="subtitulo" style={esHoy ? { color: colores.primario } : undefined}>
										{nombre.principal}
									</Texto>
									<Texto variante="suave" numberOfLines={1} style={estilos.fechaDia}>
										{nombre.fecha}
									</Texto>
								</View>
								{n > 0 ? <Etiqueta texto={n === 1 ? '1 cita' : `${n} citas`} tono={esHoy ? 'marca' : 'neutro'} /> : null}
							</View>
						)
					}}
					renderSectionFooter={({ section }) =>
						section.data.length === 0 ? (
							<View style={[estilos.nada, { backgroundColor: colores.tarjeta, borderColor: colores.borde }]}>
								<View style={[estilos.iconoNada, { backgroundColor: colores.superficieSuave }]}>
									<Ionicons name="cafe-outline" size={22} color={colores.textoSuave} />
								</View>
								<View style={estilos.textosNada}>
									<Texto variante="fuerte">{section.dia === hoy ? 'Nada para hoy' : 'Nada este día'}</Texto>
									<Texto variante="pequeno">Las llamadas, visitas y tareas con hora salen aquí.</Texto>
								</View>
							</View>
						) : null
					}
					renderItem={({ item, index, section }) => (
						<FilaEvento
							evento={item}
							primero={index === 0}
							ultimo={index === section.data.length - 1}
							onPress={item.clienteId === null ? undefined : () => abrirCliente(item.clienteId ?? '')}
						/>
					)}
					ListHeaderComponent={
						error === null ? undefined : (
							<View style={estilos.aviso}>
								<Aviso tono="error">{error}</Aviso>
							</View>
						)
					}
					ListFooterComponent={
						<View style={estilos.pie}>
							<View style={estilos.finRango}>
								<View style={[estilos.rayita, { backgroundColor: colores.borde }]} />
								<Texto variante="pequeno" style={estilos.centrado}>
									{conEventos.size === 0
										? `No tienes nada hasta el ${nombreDelDia(fin, hoy).fecha}`
										: `Hasta el ${nombreDelDia(fin, hoy).fecha}`}
								</Texto>
								<View style={[estilos.rayita, { backgroundColor: colores.borde }]} />
							</View>
							{dias < DIAS_MAXIMO ? (
								<Boton
									texto="Ver más días"
									variante="secundario"
									icono="chevron-down"
									cargando={cargando}
									onPress={() => setDias(d => Math.min(d + DIAS_MAS, DIAS_MAXIMO))}
								/>
							) : null}
						</View>
					}
					refreshControl={
						<RefreshControl
							refreshing={recargando}
							onRefresh={() => void cargar(true)}
							tintColor={colores.primario}
							colors={[colores.primario]}
							progressBackgroundColor={colores.tarjeta}
						/>
					}
				/>
			</Animated.View>
		)

	const enHoy = inicio === hoy
	return (
		<Pantalla titulo="Calendario" scroll={false}>
			<View style={[estilos.barra, { backgroundColor: colores.tarjeta, borderBottomColor: colores.borde }, sombra]}>
				<View style={estilos.cabecera}>
					<Texto variante="titulo" style={estilos.mes} numberOfLines={1}>
						{mayuscula(mesYAnio(inicio))}
					</Texto>
					<Pressable
						onPress={() => elegirDia(hoy)}
						disabled={enHoy}
						accessibilityRole="button"
						accessibilityLabel="Ir a hoy"
						accessibilityState={{ disabled: enHoy }}
						style={({ pressed }) => [
							estilos.botonHoy,
							{
								backgroundColor: enHoy ? colores.superficieSuave : pressed ? colores.primarioPulsado : colores.primario,
							},
							pressed && estilos.pulsado,
						]}
					>
						<Ionicons
							name="today-outline"
							size={20}
							color={enHoy ? colores.textoSuave : colores.sobrePrimario}
						/>
						<Texto style={[estilos.textoHoy, { color: enHoy ? colores.textoSuave : colores.sobrePrimario }]}>
							Hoy
						</Texto>
					</Pressable>
				</View>
				<TiraSemanas hoy={hoy} seleccionado={inicio} tiposPorDia={tiposPorDia} onElegir={elegirDia} />
			</View>
			{cuerpo}
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	barra: { borderBottomWidth: StyleSheet.hairlineWidth, zIndex: 1 },
	cabecera: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ESPACIO.m,
		paddingLeft: ESPACIO.m + ESPACIO.xs,
		paddingRight: ESPACIO.m,
		paddingTop: ESPACIO.m,
		paddingBottom: ESPACIO.s,
	},
	mes: { flexShrink: 1 },
	botonHoy: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ESPACIO.xs + 2,
		minHeight: 44,
		paddingHorizontal: ESPACIO.m,
		borderRadius: RADIO.total,
	},
	textoHoy: { fontSize: TAMANO.normal - 1, lineHeight: 22, fontWeight: '600' },
	pulsado: { transform: [{ scale: 0.96 }] },
	agenda: { flex: 1 },
	contenido: { paddingHorizontal: ESPACIO.m, paddingBottom: ESPACIO.xl, flexGrow: 1 },
	cabeceraDia: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ESPACIO.s,
		paddingTop: ESPACIO.l,
		paddingBottom: ESPACIO.m - 4,
	},
	nombreDia: { flexDirection: 'row', alignItems: 'baseline', gap: ESPACIO.s, flexShrink: 1 },
	fechaDia: { flexShrink: 1 },
	nada: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m,
		minHeight: ALTO_TOQUE + ESPACIO.l,
		marginLeft: ANCHO_HORA + ANCHO_CARRIL,
		paddingHorizontal: ESPACIO.m,
		paddingVertical: ESPACIO.m - 4,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderRadius: RADIO.m,
	},
	iconoNada: {
		width: 40,
		height: 40,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	textosNada: { flex: 1, gap: 2 },
	aviso: { paddingTop: ESPACIO.m },
	pie: { paddingTop: ESPACIO.l, gap: ESPACIO.m },
	finRango: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	rayita: { flex: 1, height: StyleSheet.hairlineWidth },
	centrado: { textAlign: 'center' },
})
