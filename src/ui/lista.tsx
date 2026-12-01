import type Ionicons from '@expo/vector-icons/Ionicons'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'

import { Boton } from '@/ui/boton'
import { Cargando, EstadoError, EstadoVacio } from '@/ui/estados'
import { ESPACIO, useColores } from '@/ui/tema'

import type { ComponentProps, ReactElement, ReactNode } from 'react'

export type PropsLista<T> = {
	datos: T[]
	renderItem: (item: T, indice: number) => ReactElement | null
	claveDe: (item: T) => string
	// first load (no data yet)
	cargando: boolean
	error: string | null
	onRecargar: () => void
	// «Cargar más» footer: only shown when hayMas
	hayMas?: boolean
	cargandoMas?: boolean
	onCargarMas?: () => void
	recargando?: boolean
	vacio?: { titulo: string; texto?: string; icono?: ComponentProps<typeof Ionicons>['name'] }
	// content above the items (search box, filters…)
	cabecera?: ReactNode
}

// list with pull-to-refresh, «Cargar más», and the loading / empty / error states built in
export const Lista = <T,>({
	datos,
	renderItem,
	claveDe,
	cargando,
	error,
	onRecargar,
	hayMas = false,
	cargandoMas = false,
	onCargarMas,
	recargando = false,
	vacio = { titulo: 'No hay nada todavía' },
	cabecera,
}: PropsLista<T>) => {
	const colores = useColores()
	const sinDatos = datos.length === 0

	let cuerpoVacio: ReactElement
	if (cargando) cuerpoVacio = <Cargando />
	else if (error !== null) cuerpoVacio = <EstadoError mensaje={error} onReintentar={onRecargar} />
	else cuerpoVacio = <EstadoVacio titulo={vacio.titulo} texto={vacio.texto} icono={vacio.icono} />

	return (
		<FlatList
			data={datos}
			keyExtractor={claveDe}
			renderItem={({ item, index }) => renderItem(item, index)}
			style={{ backgroundColor: colores.fondo }}
			contentContainerStyle={[estilos.contenido, sinDatos && estilos.lleno]}
			contentInsetAdjustmentBehavior="automatic"
			keyboardShouldPersistTaps="handled"
			ListHeaderComponent={cabecera === undefined ? undefined : <View>{cabecera}</View>}
			ListEmptyComponent={cuerpoVacio}
			ListFooterComponent={
				!sinDatos && hayMas && onCargarMas !== undefined ? (
					<View style={estilos.pie}>
						<Boton
							texto="Cargar más"
							variante="secundario"
							icono="chevron-down"
							cargando={cargandoMas}
							onPress={onCargarMas}
						/>
					</View>
				) : undefined
			}
			refreshControl={
				<RefreshControl
					refreshing={recargando}
					onRefresh={onRecargar}
					tintColor={colores.primario}
					colors={[colores.primario]}
					progressBackgroundColor={colores.tarjeta}
				/>
			}
		/>
	)
}

const estilos = StyleSheet.create({
	contenido: {
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m,
		paddingBottom: ESPACIO.xl,
		gap: ESPACIO.m - ESPACIO.xs,
	},
	pie: { paddingTop: ESPACIO.s },
	lleno: { flexGrow: 1 },
})
