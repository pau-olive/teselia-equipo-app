import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Alert, Pressable, StyleSheet, View } from 'react-native'

import { getTareas } from '@/api'
import { editarTarea } from '@/api/tareas'
import { useListaPaginada } from '@/hooks/use-lista-paginada'
import { Casilla } from '@/tareas/casilla'
import { TITULO_GRUPO, estaVencida, grupoDe, ordenarPorGrupo, textoVence, venceHoy } from '@/tareas/fechas'
import { recordarTarea, versionDeCambios } from '@/tareas/memoria'
import {
	ALTO_TOQUE,
	Boton,
	ESPACIO,
	Etiqueta,
	Lista,
	Pantalla,
	RADIO,
	Tarjeta,
	Texto,
	useColores,
	useSombra,
} from '@/ui'
import { TarjetaEsqueleto } from '@/ui/esqueleto-pulso'

import type { Tarea } from '@/api'
import type { Grupo } from '@/tareas/fechas'
import type { Href } from 'expo-router'

type Estado = 'pendientes' | 'hechas'

const PESTANAS: { valor: Estado; texto: string; icono: 'time-outline' | 'checkmark-done' }[] = [
	{ valor: 'pendientes', texto: 'Pendientes', icono: 'time-outline' },
	{ valor: 'hechas', texto: 'Hechas', icono: 'checkmark-done' },
]

// room under the last card so the floating «Nueva tarea» never covers it
const HUECO_FLOTANTE = ALTO_TOQUE + ESPACIO.xl

export default function Tareas() {
	const colores = useColores()
	const sombraFlotante = useSombra('media')
	const sombraPestana = useSombra('suave')
	const [estado, setEstado] = useState<Estado>('pendientes')
	// optimistic ticks: id → hecha, until the next reload brings the server's truth
	const [marcadas, setMarcadas] = useState<Record<string, boolean>>({})
	const lista = useListaPaginada(p => getTareas({ ...p, estado }), [estado])

	const recargar = () => {
		setMarcadas({})
		lista.recargar()
	}

	// reload when coming back from «Nueva tarea» / «Editar» with changes
	const versionVista = useRef(versionDeCambios())
	useFocusEffect(
		useCallback(() => {
			if (versionVista.current === versionDeCambios()) return
			versionVista.current = versionDeCambios()
			setMarcadas({})
			lista.recargar()
			// eslint-disable-next-line react-hooks/exhaustive-deps
		}, []),
	)

	const cambiarPestana = (nuevo: Estado) => {
		if (nuevo === estado) return
		setMarcadas({})
		setEstado(nuevo)
	}

	const alternar = (tarea: Tarea) => {
		const hecha = !(marcadas[tarea.id] ?? tarea.hecha)
		setMarcadas(m => ({ ...m, [tarea.id]: hecha }))
		editarTarea(tarea.id, { hecha }).catch((e: Error) => {
			setMarcadas(m => {
				const { [tarea.id]: _deshecha, ...resto } = m
				return resto
			})
			Alert.alert('No se ha podido guardar', e.message)
		})
	}

	const abrir = (tarea: Tarea) => {
		recordarTarea(tarea)
		router.push(`/tareas/${tarea.id}` as Href)
	}

	// pending tasks grouped Hoy / Esta semana / Más adelante / Sin fecha; done ones as they come
	const agrupada = estado === 'pendientes'
	const datos = useMemo(
		() => (agrupada ? ordenarPorGrupo(lista.datos) : lista.datos),
		[agrupada, lista.datos],
	)
	const cuentas = useMemo(() => {
		const c: Record<Grupo, number> = { hoy: 0, semana: 0, despues: 0, sinFecha: 0 }
		if (agrupada) for (const t of datos) c[grupoDe(t.vence)] += 1
		return c
	}, [agrupada, datos])
	const vencidas = useMemo(
		() => (agrupada ? datos.filter(t => !(marcadas[t.id] ?? t.hecha) && estaVencida(t.vence)).length : 0),
		[agrupada, datos, marcadas],
	)

	const etiquetaFecha = (tarea: Tarea, hecha: boolean) => {
		if (tarea.vence === null) return null
		const texto = textoVence(tarea.vence)
		if (hecha) return <Etiqueta texto={texto} />
		if (estaVencida(tarea.vence)) return <Etiqueta texto={`Vencida · ${texto}`} tono="peligro" punto />
		if (venceHoy(tarea.vence)) return <Etiqueta texto={texto} tono="aviso" punto />
		return <Etiqueta texto={texto} tono="marca" />
	}

	const renderTarea = (tarea: Tarea, indice: number) => {
		const hecha = marcadas[tarea.id] ?? tarea.hecha
		const vencida = !hecha && estaVencida(tarea.vence)
		const grupo = grupoDe(tarea.vence)
		const nuevoGrupo = agrupada && (indice === 0 || grupoDe(datos[indice - 1].vence) !== grupo)
		const ultima = indice === datos.length - 1
		const fecha = etiquetaFecha(tarea, hecha)

		return (
			<View style={[estilos.item, ultima && { marginBottom: HUECO_FLOTANTE }]}>
				{nuevoGrupo ? (
					<View style={[estilos.grupo, indice > 0 && estilos.grupoSeparado]}>
						<Texto variante="subtitulo" accessibilityRole="header">
							{TITULO_GRUPO[grupo]}
						</Texto>
						<Etiqueta texto={String(cuentas[grupo])} />
					</View>
				) : null}
				<Tarjeta
					style={[estilos.tarjeta, hecha && estado === 'pendientes' && estilos.atenuada]}
					acento={vencida ? colores.peligro : undefined}
				>
					<View style={estilos.principal}>
						<Casilla
							marcada={hecha}
							onPress={() => alternar(tarea)}
							etiqueta={
								hecha ? `Marcar «${tarea.titulo}» como pendiente` : `Marcar «${tarea.titulo}» como hecha`
							}
						/>
						<Pressable
							onPress={() => abrir(tarea)}
							accessibilityRole="button"
							accessibilityLabel={`Editar ${tarea.titulo}`}
							style={({ pressed }) => [
								estilos.cuerpo,
								pressed && { backgroundColor: colores.superficieSuave },
							]}
						>
							<Texto
								variante="subtitulo"
								style={
									hecha
										? [agrupada && estilos.tachado, { color: colores.textoSuave }]
										: undefined
								}
							>
								{tarea.titulo}
							</Texto>
							{tarea.descripcion === null || tarea.descripcion === '' ? null : (
								<Texto variante="suave" numberOfLines={2}>
									{tarea.descripcion}
								</Texto>
							)}
							{fecha === null && !(hecha && agrupada) ? null : (
								<View style={estilos.etiquetas}>
									{fecha}
									{hecha && agrupada ? <Etiqueta texto="Hecha" tono="exito" punto /> : null}
								</View>
							)}
						</Pressable>
					</View>
					{tarea.clienteId === null ? null : (
						<Pressable
							onPress={() => router.push(`/clientes/${tarea.clienteId}` as Href)}
							accessibilityRole="link"
							accessibilityLabel={`Abrir la ficha de ${tarea.clienteNombre ?? 'el cliente'}`}
							style={({ pressed }) => [
								estilos.cliente,
								{ borderTopColor: colores.borde },
								pressed && { backgroundColor: colores.superficieSuave },
							]}
						>
							<View style={[estilos.avatar, { backgroundColor: colores.primarioSuave }]}>
								<Ionicons name="person" size={18} color={colores.primario} />
							</View>
							<Texto variante="fuerte" numberOfLines={1} style={[estilos.nombreCliente, { color: colores.primario }]}>
								{tarea.clienteNombre ?? 'Cliente'}
							</Texto>
							<Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
						</Pressable>
					)}
				</Tarjeta>
				{ultima && lista.hayMas ? (
					<Boton
						texto="Cargar más"
						variante="secundario"
						icono="chevron-down"
						cargando={lista.cargandoMas}
						onPress={lista.cargarMas}
						style={estilos.cargarMas}
					/>
				) : null}
			</View>
		)
	}

	const pestanas = (
		<View style={estilos.cabecera}>
			<View
				style={[estilos.pestanas, { backgroundColor: colores.superficieSuave, borderColor: colores.borde }]}
				accessibilityRole="tablist"
			>
				{PESTANAS.map(p => {
					const activa = p.valor === estado
					return (
						<Pressable
							key={p.valor}
							onPress={() => cambiarPestana(p.valor)}
							accessibilityRole="tab"
							accessibilityState={{ selected: activa }}
							style={({ pressed }) => [
								estilos.pestana,
								activa && [{ backgroundColor: colores.tarjeta }, sombraPestana],
								pressed && !activa && { opacity: 0.7 },
							]}
						>
							<Ionicons
								name={p.icono}
								size={20}
								color={activa ? colores.primario : colores.textoSuave}
							/>
							<Texto
								variante="fuerte"
								style={{ color: activa ? colores.primario : colores.textoSuave }}
							>
								{p.texto}
							</Texto>
						</Pressable>
					)
				})}
			</View>
			{vencidas > 0 ? (
				<View style={[estilos.resumen, { backgroundColor: colores.peligroSuave }]}>
					<Ionicons name="alert-circle" size={22} color={colores.peligro} />
					<Texto variante="fuerte" style={{ color: colores.peligro }}>
						{vencidas === 1 ? '1 tarea vencida' : `${vencidas} tareas vencidas`}
					</Texto>
				</View>
			) : null}
		</View>
	)

	return (
		<Pantalla titulo="Tareas" scroll={false}>
			{lista.cargando && lista.datos.length === 0 ? (
				<View style={estilos.cargando} accessibilityLabel="Cargando tareas" accessibilityRole="progressbar">
					{pestanas}
					<TarjetaEsqueleto lineas={3} />
					<TarjetaEsqueleto />
					<TarjetaEsqueleto lineas={3} />
				</View>
			) : (
				<Lista
					{...lista}
					datos={datos}
					onRecargar={recargar}
					// «Cargar más» goes inside the last item, above the room left for the floating button
					hayMas={false}
					claveDe={t => t.id}
					renderItem={renderTarea}
					cabecera={pestanas}
					vacio={
						estado === 'pendientes'
							? {
									titulo: 'Todo al día',
									texto: 'No tienes tareas pendientes. Toca «Nueva tarea» para apuntar la siguiente.',
									icono: 'checkmark-done-circle-outline',
								}
							: {
									titulo: 'Todavía no hay tareas hechas',
									texto: 'Cuando marques una tarea, aparecerá aquí.',
									icono: 'checkbox-outline',
								}
					}
				/>
			)}
			<View style={estilos.flotante} pointerEvents="box-none">
				<Boton
					texto="Nueva tarea"
					icono="add"
					ancho={false}
					onPress={() => router.push('/tareas/nueva' as Href)}
					style={[estilos.botonFlotante, sombraFlotante]}
				/>
			</View>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	cabecera: { gap: ESPACIO.m - ESPACIO.xs, marginBottom: ESPACIO.xs },
	pestanas: {
		flexDirection: 'row',
		borderRadius: RADIO.s + 4,
		borderWidth: 1,
		padding: ESPACIO.xs,
		gap: ESPACIO.xs,
	},
	pestana: {
		flex: 1,
		flexDirection: 'row',
		gap: ESPACIO.s,
		minHeight: ALTO_TOQUE - ESPACIO.s,
		borderRadius: RADIO.s + 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
	cargarMas: { marginTop: ESPACIO.xs },
	resumen: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s,
		minHeight: 48,
		paddingHorizontal: ESPACIO.m,
		borderRadius: RADIO.s,
	},
	item: { gap: ESPACIO.s + 4 },
	grupo: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s, paddingHorizontal: ESPACIO.xs },
	grupoSeparado: { marginTop: ESPACIO.m },
	tarjeta: { padding: 0, gap: 0, overflow: 'hidden' },
	atenuada: { opacity: 0.7 },
	principal: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		paddingVertical: ESPACIO.s,
		paddingLeft: ESPACIO.xs,
	},
	cuerpo: {
		flex: 1,
		minHeight: ALTO_TOQUE,
		justifyContent: 'center',
		gap: ESPACIO.s,
		paddingVertical: ESPACIO.s + 2,
		paddingRight: ESPACIO.m,
		paddingLeft: ESPACIO.xs,
		borderRadius: RADIO.s,
	},
	tachado: { textDecorationLine: 'line-through' },
	etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s, marginTop: 2 },
	cliente: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 4,
		minHeight: ALTO_TOQUE,
		paddingHorizontal: ESPACIO.m,
		borderTopWidth: StyleSheet.hairlineWidth,
	},
	avatar: {
		width: 32,
		height: 32,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	nombreCliente: { flex: 1 },
	cargando: {
		flex: 1,
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m,
		gap: ESPACIO.m - ESPACIO.xs,
	},
	flotante: {
		position: 'absolute',
		right: ESPACIO.m + ESPACIO.xs,
		bottom: ESPACIO.m + ESPACIO.xs,
	},
	botonFlotante: { paddingHorizontal: ESPACIO.l + ESPACIO.xs },
})
