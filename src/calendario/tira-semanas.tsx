import { useEffect, useMemo, useRef } from 'react'
import { FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'

import { diaCorto, diaDelMes, lunesDe, sumarDias } from '@/calendario/fechas'
import { ORDEN_TIPOS, tipoDe } from '@/calendario/tipos'
import { ESPACIO, RADIO, TAMANO, Texto, useColores, useSombra } from '@/ui'
import { useCategorias } from '@/ui/categorias'

import type { TipoEvento } from '@/api/calendario'

// weeks before / after the current one that can be swiped to
const SEMANAS_ATRAS = 8
const SEMANAS_ADELANTE = 26

type Props = {
	hoy: string
	// first day shown in the agenda (the highlighted day)
	seleccionado: string
	// types of the things each day has in the loaded agenda (one coloured dot per type)
	tiposPorDia: ReadonlyMap<string, readonly TipoEvento[]>
	onElegir: (dia: string) => void
}

// horizontal week strip: swipe left/right to change week, tap a day to start the agenda there
export const TiraSemanas = ({ hoy, seleccionado, tiposPorDia, onElegir }: Props) => {
	const colores = useColores()
	const categorias = useCategorias()
	const sombra = useSombra('media')
	const { width } = useWindowDimensions()
	const lista = useRef<FlatList<string>>(null)

	const lunesHoy = lunesDe(hoy)
	const semanas = useMemo(
		() =>
			Array.from({ length: SEMANAS_ATRAS + 1 + SEMANAS_ADELANTE }, (_, i) =>
				sumarDias(lunesHoy, (i - SEMANAS_ATRAS) * 7),
			),
		[lunesHoy],
	)
	const indiceDe = (dia: string): number => {
		const i = semanas.indexOf(lunesDe(dia))
		return i === -1 ? SEMANAS_ATRAS : i
	}
	const indiceSeleccionado = indiceDe(seleccionado)
	// last week index scrolled by the user, so a swipe does not trigger a second scroll
	const indiceVisible = useRef(indiceSeleccionado)

	// keep the strip on the week of the selected day («Hoy» button, etc.)
	useEffect(() => {
		if (indiceVisible.current === indiceSeleccionado) return
		indiceVisible.current = indiceSeleccionado
		lista.current?.scrollToIndex({ index: indiceSeleccionado, animated: true })
	}, [indiceSeleccionado])

	return (
		<FlatList
			ref={lista}
			data={semanas}
			keyExtractor={lunes => lunes}
			horizontal
			pagingEnabled
			showsHorizontalScrollIndicator={false}
			initialScrollIndex={indiceSeleccionado}
			getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
			onMomentumScrollEnd={e => {
				const indice = Math.round(e.nativeEvent.contentOffset.x / width)
				const lunes = semanas[indice]
				if (lunes === undefined || indice === indiceVisible.current) return
				indiceVisible.current = indice
				// the current week starts at today; any other week at its Monday
				onElegir(indice === SEMANAS_ATRAS ? hoy : lunes)
			}}
			renderItem={({ item: lunes }) => (
				<View style={[estilos.semana, { width }]}>
					{Array.from({ length: 7 }, (_, i) => {
						const dia = sumarDias(lunes, i)
						const elegido = dia === seleccionado
						const esHoy = dia === hoy
						const pasado = dia < hoy
						const tipos = tiposPorDia.get(dia) ?? []
						const colorNumero = elegido
							? colores.sobrePrimario
							: esHoy
								? colores.primario
								: pasado
									? colores.textoSuave
									: colores.texto
						return (
							<Pressable
								key={dia}
								onPress={() => onElegir(dia)}
								accessibilityRole="button"
								accessibilityState={{ selected: elegido }}
								accessibilityLabel={`${diaCorto(dia)} ${diaDelMes(dia)}${esHoy ? ', hoy' : ''}${
									tipos.length > 0 ? ', con citas' : ''
								}`}
								style={({ pressed }) => [estilos.hueco, pressed && estilos.pulsado]}
							>
								{({ pressed }) => (
									<View
										style={[
											estilos.dia,
											elegido
												? [{ backgroundColor: colores.primario, borderColor: colores.primario }, sombra]
												: {
														backgroundColor: pressed ? colores.superficieSuave : 'transparent',
														borderColor: esHoy ? colores.primario : 'transparent',
													},
										]}
									>
										<Texto
											style={[
												estilos.nombre,
												{
													color: elegido
														? colores.sobreCabeceraSuave
														: esHoy
															? colores.primario
															: colores.textoSuave,
												},
											]}
										>
											{diaCorto(dia)}
										</Texto>
										<Texto variante="dato" style={[estilos.numero, { color: colorNumero }]}>
											{diaDelMes(dia)}
										</Texto>
										<View style={estilos.puntos}>
											{ORDEN_TIPOS.filter(t => tipos.includes(t)).map(t => (
												<View
													key={t}
													style={[
														estilos.punto,
														{
															backgroundColor: elegido
																? colores.sobrePrimario
																: categorias[tipoDe(t).categoria].color,
														},
													]}
												/>
											))}
										</View>
									</View>
								)}
							</Pressable>
						)
					})}
				</View>
			)}
		/>
	)
}

const estilos = StyleSheet.create({
	semana: {
		flexDirection: 'row',
		paddingHorizontal: ESPACIO.s,
		paddingTop: ESPACIO.xs,
		paddingBottom: ESPACIO.m,
	},
	// the whole column is the touch target (≥ 56 high)
	hueco: { flex: 1, alignItems: 'center' },
	dia: {
		width: 46,
		minHeight: 78,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 2,
		paddingVertical: ESPACIO.s,
		borderRadius: RADIO.total,
		borderWidth: 1.5,
	},
	nombre: { fontSize: 13, lineHeight: 17, fontWeight: '500', textTransform: 'capitalize' },
	numero: { fontSize: TAMANO.grande, lineHeight: 26, fontWeight: '700' },
	puntos: { flexDirection: 'row', gap: 3, height: 6, alignItems: 'center' },
	punto: { width: 6, height: 6, borderRadius: RADIO.total },
	pulsado: { transform: [{ scale: 0.94 }] },
})
