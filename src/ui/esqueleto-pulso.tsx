import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native'

import { ESPACIO, RADIO, useColores, useSombra } from '@/ui/tema'

import type { DimensionValue, StyleProp, ViewStyle } from 'react-native'

type PropsBloque = {
	ancho?: DimensionValue
	alto?: number
	radio?: number
	style?: StyleProp<ViewStyle>
}

// pulso suave compartido por todos los bloques de una pantalla que carga
const usePulso = () => {
	const valor = useRef(new Animated.Value(0.55)).current
	useEffect(() => {
		const bucle = Animated.loop(
			Animated.sequence([
				Animated.timing(valor, {
					toValue: 1,
					duration: 700,
					easing: Easing.inOut(Easing.quad),
					useNativeDriver: Platform.OS !== 'web',
				}),
				Animated.timing(valor, {
					toValue: 0.55,
					duration: 700,
					easing: Easing.inOut(Easing.quad),
					useNativeDriver: Platform.OS !== 'web',
				}),
			]),
		)
		bucle.start()
		return () => bucle.stop()
	}, [valor])
	return valor
}

// bloque gris que late mientras llegan los datos (sustituye a una línea de texto, un icono…)
export const Esqueleto = ({ ancho = '100%', alto = 18, radio = RADIO.s, style }: PropsBloque) => {
	const colores = useColores()
	const opacidad = usePulso()
	return (
		<Animated.View
			style={[
				{ width: ancho, height: alto, borderRadius: radio, backgroundColor: colores.superficieSuave },
				{ opacity: opacidad },
				style,
			]}
		/>
	)
}

// tarjeta de relleno con la forma de una fila de lista (icono/casilla + dos líneas)
export const TarjetaEsqueleto = ({ lineas = 2 }: { lineas?: number }) => {
	const colores = useColores()
	const sombra = useSombra('suave')
	return (
		<View
			style={[estilos.tarjeta, { backgroundColor: colores.tarjeta, borderColor: colores.borde }, sombra]}
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Esqueleto ancho={32} alto={32} radio={RADIO.s + 2} />
			<View style={estilos.lineas}>
				<Esqueleto ancho="72%" alto={20} />
				{Array.from({ length: Math.max(0, lineas - 1) }, (_, i) => (
					<Esqueleto key={i} ancho={i % 2 === 0 ? '45%' : '60%'} alto={16} />
				))}
			</View>
		</View>
	)
}

const estilos = StyleSheet.create({
	tarjeta: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: ESPACIO.m,
		borderWidth: 1,
		borderRadius: RADIO.m,
		padding: ESPACIO.m + ESPACIO.xs,
	},
	lineas: { flex: 1, gap: ESPACIO.s + 2, paddingTop: ESPACIO.xs },
})
