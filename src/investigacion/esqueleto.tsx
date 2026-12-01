import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'

import { ESPACIO, RADIO, Tarjeta, useColores } from '@/ui'

import type { DimensionValue } from 'react-native'

// bloque gris que late mientras carga (sustituye al texto/foto que vendrá)
export const Hueso = ({ ancho = '100%', alto = 18, radio = RADIO.s }: { ancho?: DimensionValue; alto?: number; radio?: number }) => {
	const colores = useColores()
	const opacidad = useRef(new Animated.Value(0.55)).current
	useEffect(() => {
		const latido = Animated.loop(
			Animated.sequence([
				Animated.timing(opacidad, { toValue: 1, duration: 700, useNativeDriver: true }),
				Animated.timing(opacidad, { toValue: 0.55, duration: 700, useNativeDriver: true }),
			]),
		)
		latido.start()
		return () => latido.stop()
	}, [opacidad])
	return (
		<Animated.View
			style={{ width: ancho, height: alto, borderRadius: radio, backgroundColor: colores.superficieSuave, opacity: opacidad }}
		/>
	)
}

// tarjeta de la lista mientras carga
export const EsqueletoTarjeta = () => (
	<Tarjeta style={estilos.tarjeta}>
		<Hueso alto={150} radio={0} />
		<View style={estilos.cuerpo}>
			<Hueso ancho={110} alto={26} radio={RADIO.total} />
			<Hueso ancho="80%" alto={24} />
			<Hueso ancho="60%" />
			<View style={estilos.fila}>
				<View style={estilos.flex}>
					<Hueso alto={56} />
				</View>
				<Hueso ancho={110} alto={56} />
			</View>
		</View>
	</Tarjeta>
)

export const EsqueletoLista = () => (
	<View style={estilos.lista} accessibilityLabel="Cargando visitas" accessibilityRole="progressbar">
		<EsqueletoTarjeta />
		<EsqueletoTarjeta />
	</View>
)

// formulario mientras carga: cabecera + un par de grupos
export const EsqueletoFormulario = () => (
	<View style={estilos.formulario} accessibilityLabel="Cargando la investigación" accessibilityRole="progressbar">
		<Tarjeta relleno="amplio">
			<Hueso ancho="75%" alto={30} />
			<Hueso ancho="55%" />
			<Hueso ancho={130} alto={26} radio={RADIO.total} />
			<Hueso alto={56} />
		</Tarjeta>
		<Hueso ancho={140} alto={24} />
		<Tarjeta relleno="amplio">
			<Hueso ancho={120} alto={16} />
			<View style={estilos.fila}>
				<View style={estilos.flex}>
					<Hueso alto={56} />
				</View>
				<View style={estilos.flex}>
					<Hueso alto={56} />
				</View>
			</View>
			<Hueso ancho={120} alto={16} />
			<Hueso alto={120} />
		</Tarjeta>
	</View>
)

const estilos = StyleSheet.create({
	tarjeta: { padding: 0, gap: 0, overflow: 'hidden' },
	cuerpo: { padding: ESPACIO.m, gap: ESPACIO.s + 2 },
	fila: { flexDirection: 'row', gap: ESPACIO.s + 2 },
	flex: { flex: 1 },
	lista: { gap: ESPACIO.m - ESPACIO.xs },
	formulario: { gap: ESPACIO.m },
})
