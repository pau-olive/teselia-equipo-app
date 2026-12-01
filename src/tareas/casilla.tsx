import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, Pressable, StyleSheet } from 'react-native'

import { ALTO_TOQUE, RADIO, useColores } from '@/ui'

type Props = {
	marcada: boolean
	onPress: () => void
	etiqueta: string
}

const NATIVO = Platform.OS !== 'web'
const LADO = 32

// big tick box: the whole 56 px square is the tap target. Ticking fills it in green with a
// little spring «pop» and the check grows in; unticking fades it back to the empty box.
export const Casilla = ({ marcada, onPress, etiqueta }: Props) => {
	const colores = useColores()
	const relleno = useRef(new Animated.Value(marcada ? 1 : 0)).current
	const rebote = useRef(new Animated.Value(1)).current
	const primera = useRef(true)

	useEffect(() => {
		if (primera.current) {
			primera.current = false
			return
		}
		Animated.timing(relleno, {
			toValue: marcada ? 1 : 0,
			duration: marcada ? 180 : 140,
			easing: Easing.out(Easing.cubic),
			useNativeDriver: NATIVO,
		}).start()
		if (marcada) {
			rebote.setValue(0.82)
			Animated.spring(rebote, {
				toValue: 1,
				friction: 4,
				tension: 220,
				useNativeDriver: NATIVO,
			}).start()
		}
	}, [marcada, relleno, rebote])

	const escalaCheck = relleno.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] })

	return (
		<Pressable
			onPress={onPress}
			hitSlop={8}
			accessibilityRole="checkbox"
			accessibilityState={{ checked: marcada }}
			accessibilityLabel={etiqueta}
			style={estilos.toque}
		>
			{({ pressed }) => (
				<Animated.View
					style={[
						estilos.caja,
						{ borderColor: marcada ? colores.exito : pressed ? colores.primario : colores.bordeFuerte },
						{ backgroundColor: pressed ? colores.primarioSuave : colores.tarjeta },
						{ transform: [{ scale: pressed ? 0.92 : rebote }] },
					]}
				>
					<Animated.View
						style={[
							StyleSheet.absoluteFill,
							estilos.relleno,
							{ backgroundColor: colores.exito, opacity: relleno },
						]}
					>
						<Animated.View style={{ transform: [{ scale: escalaCheck }] }}>
							<Ionicons name="checkmark" size={24} color={colores.tarjeta} />
						</Animated.View>
					</Animated.View>
				</Animated.View>
			)}
		</Pressable>
	)
}

const estilos = StyleSheet.create({
	toque: {
		width: ALTO_TOQUE,
		height: ALTO_TOQUE,
		alignItems: 'center',
		justifyContent: 'center',
	},
	caja: {
		width: LADO,
		height: LADO,
		borderWidth: 2,
		borderRadius: RADIO.s + 2,
		overflow: 'hidden',
	},
	relleno: { alignItems: 'center', justifyContent: 'center' },
})
