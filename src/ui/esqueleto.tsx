import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native'

import { RADIO, useColores } from '@/ui/tema'

import type { DimensionValue, StyleProp, ViewStyle } from 'react-native'

type Props = {
	ancho?: DimensionValue
	alto?: number
	// 'total' para círculos y píldoras
	radio?: keyof typeof RADIO
	style?: StyleProp<ViewStyle>
}

// bloque gris que «respira» mientras llega el contenido (skeleton). Respeta «reducir movimiento».
// Se importa desde '@/ui/esqueleto'.
export const Esqueleto = ({ ancho = '100%', alto = 18, radio = 's', style }: Props) => {
	const colores = useColores()
	const opacidad = useRef(new Animated.Value(0.55)).current

	useEffect(() => {
		let bucle: Animated.CompositeAnimation | null = null
		let vivo = true
		void AccessibilityInfo.isReduceMotionEnabled()
			.catch(() => false)
			.then(reducir => {
				if (!vivo || reducir) return
				bucle = Animated.loop(
					Animated.sequence([
						Animated.timing(opacidad, { toValue: 1, duration: 700, useNativeDriver: true }),
						Animated.timing(opacidad, { toValue: 0.55, duration: 700, useNativeDriver: true }),
					]),
				)
				bucle.start()
			})
		return () => {
			vivo = false
			bucle?.stop()
		}
	}, [opacidad])

	return (
		<Animated.View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				estilos.bloque,
				{ width: ancho, height: alto, borderRadius: RADIO[radio], backgroundColor: colores.superficieSuave },
				{ opacity: opacidad },
				style,
			]}
		/>
	)
}

const estilos = StyleSheet.create({
	bloque: { overflow: 'hidden' },
})
