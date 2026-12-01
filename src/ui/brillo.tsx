import { useEffect, useRef } from 'react'
import { Animated, Easing } from 'react-native'

import { RADIO, useColores } from '@/ui/tema'

import type { DimensionValue, StyleProp, ViewStyle } from 'react-native'

type Props = {
	ancho?: DimensionValue
	alto?: DimensionValue
	radio?: number
	style?: StyleProp<ViewStyle>
}

// bloque gris que «respira» mientras llega el contenido (skeleton). Mismo hueco que el contenido
// final para que nada salte al cargar. Se usa en grupo: varios <Esqueleto> imitan una tarjeta o ficha.
export const Esqueleto = ({ ancho = '100%', alto = 18, radio = RADIO.s, style }: Props) => {
	const colores = useColores()
	const opacidad = useRef(new Animated.Value(0.55)).current

	useEffect(() => {
		const latido = Animated.loop(
			Animated.sequence([
				Animated.timing(opacidad, {
					toValue: 1,
					duration: 700,
					easing: Easing.inOut(Easing.quad),
					useNativeDriver: true,
				}),
				Animated.timing(opacidad, {
					toValue: 0.55,
					duration: 700,
					easing: Easing.inOut(Easing.quad),
					useNativeDriver: true,
				}),
			]),
		)
		latido.start()
		return () => latido.stop()
	}, [opacidad])

	return (
		<Animated.View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				{ width: ancho, height: alto, borderRadius: radio, backgroundColor: colores.superficieSuave },
				style,
				{ opacity: opacidad },
			]}
		/>
	)
}
