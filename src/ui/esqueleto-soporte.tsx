import { useEffect, useRef } from 'react'
import { Animated, Platform } from 'react-native'

import { RADIO, useColores } from '@/ui/tema'

import type { DimensionValue, StyleProp, ViewStyle } from 'react-native'

type Props = {
	ancho?: DimensionValue
	alto?: number
	radio?: number
	style?: StyleProp<ViewStyle>
}

// bloque gris que «respira» mientras llega el contenido (skeleton). Varios juntos dibujan la forma
// de lo que va a aparecer (tarjetas, burbujas…), mejor que un círculo girando.
export const Esqueleto = ({ ancho = '100%', alto = 18, radio = RADIO.s, style }: Props) => {
	const colores = useColores()
	const opacidad = useRef(new Animated.Value(0.55)).current
	useEffect(() => {
		const nativo = Platform.OS !== 'web'
		const bucle = Animated.loop(
			Animated.sequence([
				Animated.timing(opacidad, { toValue: 1, duration: 700, useNativeDriver: nativo }),
				Animated.timing(opacidad, { toValue: 0.55, duration: 700, useNativeDriver: nativo }),
			]),
		)
		bucle.start()
		return () => bucle.stop()
	}, [opacidad])
	return (
		<Animated.View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				{ width: ancho, height: alto, borderRadius: radio, backgroundColor: colores.superficieSuave },
				{ opacity: opacidad },
				style,
			]}
		/>
	)
}
