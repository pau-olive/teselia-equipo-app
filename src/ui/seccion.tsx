import { Pressable, StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { ESPACIO, useColores } from '@/ui/tema'

import type { ReactNode } from 'react'

type Props = {
	titulo: string
	// enlace a la derecha del título («Ver todo», «Añadir»)
	accion?: { texto: string; onPress: () => void }
	children: ReactNode
}

// bloque con título dentro de una pantalla larga (ficha de cliente: «Notas», «Actividad»…)
export const Seccion = ({ titulo, accion, children }: Props) => {
	const colores = useColores()
	return (
		<View style={estilos.seccion}>
			<View style={estilos.cabecera}>
				<Texto variante="subtitulo" style={estilos.titulo} accessibilityRole="header">
					{titulo}
				</Texto>
				{accion === undefined ? null : (
					<Pressable
						onPress={accion.onPress}
						accessibilityRole="button"
						hitSlop={12}
						style={({ pressed }) => pressed && { opacity: 0.6 }}
					>
						<Texto variante="enlace" style={{ color: colores.primario }}>
							{accion.texto}
						</Texto>
					</Pressable>
				)}
			</View>
			{children}
		</View>
	)
}

const estilos = StyleSheet.create({
	seccion: { gap: ESPACIO.s + 4, marginTop: ESPACIO.s },
	cabecera: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ESPACIO.m,
	},
	titulo: { flex: 1 },
})
