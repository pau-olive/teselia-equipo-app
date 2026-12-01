import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated, Easing } from 'react-native'

import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

type Props = {
	children: ReactNode
	// retraso en ms (para escalonar bloques: 0, 60, 120…)
	retraso?: number
	style?: StyleProp<ViewStyle>
}

// entrada suave: el contenido aparece subiendo 8 px con un fundido (220 ms). Sin movimiento si el
// móvil tiene «reducir movimiento».
export const Aparecer = ({ children, retraso = 0, style }: Props) => {
	const avance = useRef(new Animated.Value(0)).current

	useEffect(() => {
		let vivo = true
		void AccessibilityInfo.isReduceMotionEnabled()
			.catch(() => false)
			.then(reducir => {
				if (!vivo) return
				if (reducir) {
					avance.setValue(1)
					return
				}
				Animated.timing(avance, {
					toValue: 1,
					duration: 220,
					delay: retraso,
					easing: Easing.out(Easing.cubic),
					useNativeDriver: true,
				}).start()
			})
		return () => {
			vivo = false
		}
	}, [avance, retraso])

	return (
		<Animated.View
			style={[
				{
					opacity: avance,
					transform: [{ translateY: avance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
				},
				style,
			]}
		>
			{children}
		</Animated.View>
	)
}
