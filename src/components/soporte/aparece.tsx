import { useEffect, useRef } from 'react'
import { Animated, Platform } from 'react-native'

import type { ReactNode } from 'react'

// entra con un fundido y un pequeño desliz hacia arriba (mensajes nuevos del chat)
export const Aparece = ({ children }: { children: ReactNode }) => {
	const avance = useRef(new Animated.Value(0)).current
	useEffect(() => {
		Animated.timing(avance, {
			toValue: 1,
			duration: 220,
			useNativeDriver: Platform.OS !== 'web',
		}).start()
	}, [avance])
	return (
		<Animated.View
			style={{
				opacity: avance,
				transform: [{ translateY: avance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
			}}
		>
			{children}
		</Animated.View>
	)
}
