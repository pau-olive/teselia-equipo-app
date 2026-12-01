import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { ESPACIO, RADIO, useColores } from '@/ui/tema'

import type { ComponentProps } from 'react'

type Props = {
	texto: string
	icono?: ComponentProps<typeof Ionicons>['name']
	// 'suave' gris (dato neutro: ciudad, m²) · 'marca' azul suave (categoría: tipo de activo)
	tono?: 'suave' | 'marca'
}

// píldora de dato con icono («Madrid», «Piso», «85 m²»): características de un elemento, no estados
// (para estados y fases usa <Etiqueta>)
export const ChipDato = ({ texto, icono, tono = 'suave' }: Props) => {
	const colores = useColores()
	const marca = tono === 'marca'
	const color = marca ? colores.primario : colores.texto
	return (
		<View
			style={[
				estilos.chip,
				{
					backgroundColor: marca ? colores.primarioSuave : colores.superficieSuave,
				},
			]}
		>
			{icono === undefined ? null : (
				<Ionicons name={icono} size={16} color={marca ? colores.primario : colores.textoSuave} />
			)}
			<Texto numberOfLines={1} style={[estilos.texto, { color }]}>
				{texto}
			</Texto>
		</View>
	)
}

const estilos = StyleSheet.create({
	chip: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.xs + 2,
		minHeight: 32,
		maxWidth: '100%',
		paddingHorizontal: ESPACIO.s + 4,
		paddingVertical: ESPACIO.xs,
		borderRadius: RADIO.total,
	},
	texto: { fontSize: 15, lineHeight: 20, fontWeight: '500', flexShrink: 1 },
})
