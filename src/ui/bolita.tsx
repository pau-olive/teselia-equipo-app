import { StyleSheet, View } from 'react-native'

import { RADIO, useColores } from '@/ui/tema'

import type { StyleProp, ViewStyle } from 'react-native'

type Props = {
	// relleno; sin color = aro punteado («sin marcar»)
	color?: string | null
	// borde (por defecto el mismo color; el blanco necesita uno oscuro para verse)
	borde?: string
	tamano?: number
	// apagada (estado no marcado): se ve pero a medias
	apagada?: boolean
	style?: StyleProp<ViewStyle>
}

// punto de color de un estado de negocio (marcas de ocupa, fases…). Se importa desde '@/ui/bolita'.
export const Bolita = ({ color, borde, tamano = 14, apagada = false, style }: Props) => {
	const colores = useColores()
	const sinColor = color === null || color === undefined
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				estilos.bolita,
				{
					width: tamano,
					height: tamano,
					backgroundColor: sinColor ? 'transparent' : color,
					borderColor: sinColor ? colores.bordeFuerte : (borde ?? color),
					borderStyle: sinColor ? 'dashed' : 'solid',
					borderWidth: tamano >= 14 ? 2 : 1.5,
					opacity: apagada ? 0.3 : 1,
				},
				style,
			]}
		/>
	)
}

const estilos = StyleSheet.create({
	bolita: { borderRadius: RADIO.total },
})
