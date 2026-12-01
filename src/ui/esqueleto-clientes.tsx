import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated, Easing } from 'react-native'

import { RADIO, useColores } from '@/ui/tema'

import type { DimensionValue, StyleProp, ViewStyle } from 'react-native'

type Props = {
	ancho?: DimensionValue
	alto?: number
	// radio (por defecto RADIO.s); RADIO.total para círculos
	radio?: number
	// color del bloque (por defecto superficieSuave); encima de la franja azul usa sobreCabeceraSuave
	color?: string
	style?: StyleProp<ViewStyle>
}

// bloque gris que «late» mientras llega el contenido (skeleton). Respeta «reducir movimiento».
export const Esqueleto = ({ ancho = '100%', alto = 18, radio = RADIO.s, color, style }: Props) => {
	const colores = useColores()
	const pulso = useRef(new Animated.Value(0.55)).current

	useEffect(() => {
		let bucle: Animated.CompositeAnimation | null = null
		let vivo = true
		void AccessibilityInfo.isReduceMotionEnabled()
			.catch(() => false)
			.then(reducir => {
				if (!vivo || reducir) return
				bucle = Animated.loop(
					Animated.sequence([
						Animated.timing(pulso, {
							toValue: 1,
							duration: 700,
							easing: Easing.inOut(Easing.quad),
							useNativeDriver: true,
						}),
						Animated.timing(pulso, {
							toValue: 0.55,
							duration: 700,
							easing: Easing.inOut(Easing.quad),
							useNativeDriver: true,
						}),
					]),
				)
				bucle.start()
			})
		return () => {
			vivo = false
			bucle?.stop()
		}
	}, [pulso])

	return (
		<Animated.View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				{
					width: ancho,
					height: alto,
					borderRadius: radio,
					backgroundColor: color ?? colores.superficieSuave,
					opacity: pulso,
				},
				style,
			]}
		/>
	)
}
