import { Pressable, StyleSheet, View } from 'react-native'

import { ALTO_TOQUE, ESPACIO, RADIO, Texto, useColores, useSombra } from '@/ui'

type Props<T extends string> = {
	opciones: { valor: T; texto: string }[]
	valor: T
	onCambiar: (valor: T) => void
}

// «Pendientes / Hechas»: caja gris con el segmento activo en blanco y texto azul (patrón de src/ui)
export const Segmentos = <T extends string>({ opciones, valor, onCambiar }: Props<T>) => {
	const colores = useColores()
	const sombra = useSombra('suave')
	return (
		<View
			style={[estilos.caja, { backgroundColor: colores.superficieSuave, borderColor: colores.borde }]}
			accessibilityRole="tablist"
		>
			{opciones.map(o => {
				const activo = o.valor === valor
				return (
					<Pressable
						key={o.valor}
						onPress={() => onCambiar(o.valor)}
						accessibilityRole="tab"
						accessibilityState={{ selected: activo }}
						style={({ pressed }) => [
							estilos.segmento,
							activo && [{ backgroundColor: colores.tarjeta }, sombra],
							pressed && !activo && { opacity: 0.6 },
						]}
					>
						<Texto
							variante="fuerte"
							style={{ color: activo ? colores.primario : colores.textoSuave }}
						>
							{o.texto}
						</Texto>
					</Pressable>
				)
			})}
		</View>
	)
}

const estilos = StyleSheet.create({
	caja: {
		flexDirection: 'row',
		borderRadius: RADIO.s + 4,
		borderWidth: 1,
		padding: ESPACIO.xs,
		gap: ESPACIO.xs,
	},
	segmento: {
		flex: 1,
		minHeight: ALTO_TOQUE - ESPACIO.s,
		borderRadius: RADIO.s + 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
