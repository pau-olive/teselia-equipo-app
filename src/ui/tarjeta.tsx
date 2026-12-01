import { Pressable, StyleSheet, View } from 'react-native'

import { ESPACIO, RADIO, useColores, useSombra } from '@/ui/tema'

import type { ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

type Props = {
	children: ReactNode
	// si se pasa, toda la tarjeta se puede tocar
	onPress?: () => void
	style?: StyleProp<ViewStyle>
	accessibilityLabel?: string
	// opcionales:
	// 'normal' blanca con sombra suave · 'plana' sin sombra (dentro de otra tarjeta o listas densas)
	// 'destacada' fondo azul muy suave con borde azul (lo que pide atención: hoy, no leído…)
	variante?: 'normal' | 'plana' | 'destacada'
	// franja de color a la izquierda (estado / categoría), como las tarjetas de activo de la web
	acento?: string
	// relleno interior: 'normal' 16 · 'amplio' 24 (resúmenes, cabeceras de ficha)
	relleno?: 'normal' | 'amplio'
}

export const Tarjeta = ({
	children,
	onPress,
	style,
	accessibilityLabel,
	variante = 'normal',
	acento,
	relleno = 'normal',
}: Props) => {
	const colores = useColores()
	const sombra = useSombra('suave')
	const destacada = variante === 'destacada'
	const base: StyleProp<ViewStyle> = [
		estilos.tarjeta,
		relleno === 'amplio' && estilos.amplia,
		{
			backgroundColor: destacada ? colores.primarioSuave : colores.tarjeta,
			borderColor: destacada ? colores.primario : colores.borde,
		},
		variante === 'normal' && sombra,
		acento !== undefined && { borderLeftWidth: 4, borderLeftColor: acento },
		style,
	]
	if (onPress === undefined) return <View style={base}>{children}</View>
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			style={({ pressed }) => [
				base,
				pressed && { backgroundColor: destacada ? colores.primarioSuave : colores.superficieSuave },
				pressed && estilos.pulsada,
			]}
		>
			{children}
		</Pressable>
	)
}

const estilos = StyleSheet.create({
	tarjeta: {
		borderWidth: 1,
		borderRadius: RADIO.m,
		padding: ESPACIO.m,
		gap: ESPACIO.s,
	},
	amplia: { padding: ESPACIO.l, gap: ESPACIO.m },
	pulsada: { transform: [{ scale: 0.99 }] },
})
