import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native'

import { RADIO, useColores } from '@/ui'

// opacidad < 1 para un tramo «a medias» del mismo color (p. ej. horas aún sin validar)
type Tramo = { valor: number; color: string; opacidad?: number }

type Props = {
	// 0-100 por tramo, uno detrás de otro (p. ej. validadas + pendientes)
	tramos: Tramo[]
	alto?: number
	accessibilityLabel?: string
}

const recortar = (n: number): number => Math.min(100, Math.max(0, Number.isFinite(n) ? n : 0))

// barra gruesa de esquinas redondas; se llena con una animación suave al aparecer
export const BarraProgreso = ({ tramos, alto = 20, accessibilityLabel }: Props) => {
	const colores = useColores()
	const avance = useRef(new Animated.Value(0)).current
	const total = recortar(tramos.reduce((s, t) => s + recortar(t.valor), 0))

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
				Animated.timing(avance, { toValue: 1, duration: 750, useNativeDriver: false }).start()
			})
		return () => {
			vivo = false
		}
	}, [avance])

	const ancho = avance.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${total}%`] })

	return (
		<View
			style={[estilos.pista, { height: alto, backgroundColor: colores.superficieSuave }]}
			accessibilityRole="progressbar"
			accessibilityLabel={accessibilityLabel}
			accessibilityValue={{ min: 0, max: 100, now: Math.round(total) }}
		>
			<Animated.View style={[estilos.relleno, { width: ancho }]}>
				{tramos.map((t, i) => {
					const v = recortar(t.valor)
					if (v <= 0 || total <= 0) return null
					return <View key={i} style={{ flexGrow: v, flexBasis: 0, backgroundColor: t.color, opacity: t.opacidad ?? 1 }} />
				})}
			</Animated.View>
		</View>
	)
}

const estilos = StyleSheet.create({
	pista: { borderRadius: RADIO.total, overflow: 'hidden' },
	relleno: { height: '100%', flexDirection: 'row', borderRadius: RADIO.total, overflow: 'hidden' },
})
