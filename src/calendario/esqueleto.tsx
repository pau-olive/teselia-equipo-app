import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'

import { ANCHO_CARRIL, ANCHO_HORA } from '@/calendario/evento'
import { ESPACIO, RADIO, useColores } from '@/ui'

// placeholder of the agenda while the first load runs: same shape as the real rows, gently pulsing
export const EsqueletoAgenda = () => {
	const colores = useColores()
	const pulso = useRef(new Animated.Value(0.55)).current

	useEffect(() => {
		const animacion = Animated.loop(
			Animated.sequence([
				Animated.timing(pulso, { toValue: 1, duration: 700, useNativeDriver: true }),
				Animated.timing(pulso, { toValue: 0.55, duration: 700, useNativeDriver: true }),
			]),
		)
		animacion.start()
		return () => animacion.stop()
	}, [pulso])

	const bloque = { backgroundColor: colores.superficieSuave }
	return (
		<Animated.View
			style={[estilos.contenido, { opacity: pulso }]}
			accessibilityRole="progressbar"
			accessibilityLabel="Cargando tu agenda…"
		>
			<View style={estilos.cabecera}>
				<View style={[bloque, estilos.titulo]} />
				<View style={[bloque, estilos.fecha]} />
			</View>
			{[0, 1, 2, 3].map(i => (
				<View key={i} style={estilos.fila}>
					<View style={estilos.columnaHora}>
						<View style={[bloque, estilos.hora]} />
					</View>
					<View style={estilos.carril}>
						<View style={[bloque, estilos.nodo]} />
					</View>
					<View style={[estilos.tarjeta, { backgroundColor: colores.tarjeta, borderColor: colores.borde }]}>
						<View style={[bloque, estilos.pildora]} />
						<View style={[bloque, estilos.linea, { width: i % 2 === 0 ? '85%' : '65%' }]} />
						<View style={[bloque, estilos.lineaCorta]} />
					</View>
				</View>
			))}
		</Animated.View>
	)
}

const estilos = StyleSheet.create({
	contenido: { paddingHorizontal: ESPACIO.m, paddingTop: ESPACIO.l, gap: ESPACIO.m - 4 },
	cabecera: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s, paddingBottom: ESPACIO.s },
	titulo: { width: 64, height: 24, borderRadius: RADIO.s },
	fecha: { width: 150, height: 18, borderRadius: RADIO.s },
	fila: { flexDirection: 'row' },
	columnaHora: { width: ANCHO_HORA, paddingTop: ESPACIO.m },
	hora: { width: 50, height: 22, borderRadius: RADIO.s },
	carril: { width: ANCHO_CARRIL, alignItems: 'center', paddingTop: ESPACIO.m - 5 },
	nodo: { width: 40, height: 40, borderRadius: RADIO.total },
	tarjeta: { flex: 1, borderWidth: 1, borderRadius: RADIO.m, padding: ESPACIO.m, gap: ESPACIO.s + 2 },
	pildora: { width: 72, height: 20, borderRadius: RADIO.total },
	linea: { height: 20, borderRadius: RADIO.s },
	lineaCorta: { width: '45%', height: 16, borderRadius: RADIO.s },
})
