import { Stack } from 'expo-router'
import { ScrollView, StyleSheet, View } from 'react-native'

import { ESPACIO, useColores } from '@/ui/tema'

import type { ReactNode } from 'react'

type Props = {
	// title shown in the header of the section's stack
	titulo?: string
	// false when the content is a Lista (it scrolls by itself)
	scroll?: boolean
	children: ReactNode
}

export const Pantalla = ({ titulo, scroll = true, children }: Props) => {
	const colores = useColores()
	const fondo = { backgroundColor: colores.fondo }
	return (
		<>
			{titulo === undefined ? null : <Stack.Screen options={{ title: titulo }} />}
			{scroll ? (
				<ScrollView
					style={[estilos.base, fondo]}
					contentContainerStyle={estilos.contenido}
					keyboardShouldPersistTaps="handled"
					contentInsetAdjustmentBehavior="automatic"
				>
					{children}
				</ScrollView>
			) : (
				<View style={[estilos.base, fondo]}>{children}</View>
			)}
		</>
	)
}

const estilos = StyleSheet.create({
	base: { flex: 1 },
	contenido: {
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m + ESPACIO.xs,
		paddingBottom: ESPACIO.xxl,
		gap: ESPACIO.m,
		flexGrow: 1,
	},
})
