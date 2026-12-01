import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { ALTO_TOQUE, ESPACIO, RADIO, useColores } from '@/ui/tema'

import type { ComponentProps, ReactNode } from 'react'

type Props = {
	titulo: string
	subtitulo?: string
	icono?: ComponentProps<typeof Ionicons>['name']
	// color del icono y su cuadrado (por defecto azul de marca)
	colorIcono?: string
	// a la derecha: un número, una Etiqueta…; si hay onPress se añade la flecha
	derecha?: ReactNode
	onPress?: () => void
	// quita la línea de abajo (la última fila de un grupo)
	ultima?: boolean
}

// fila de menú / ajuste: icono en cuadrado suave + título + flecha. Varias seguidas dentro de una
// <Tarjeta style={{ padding: 0, gap: 0 }}> forman un grupo como el de «Más».
export const Fila = ({
	titulo,
	subtitulo,
	icono,
	colorIcono,
	derecha,
	onPress,
	ultima = false,
}: Props) => {
	const colores = useColores()
	const color = colorIcono ?? colores.primario
	const contenido = (pulsada: boolean) => (
		<View
			style={[
				estilos.fila,
				{ backgroundColor: pulsada ? colores.superficieSuave : 'transparent' },
			]}
		>
			{icono === undefined ? null : (
				<View
					style={[
						estilos.icono,
						{ backgroundColor: colorIcono === undefined ? colores.primarioSuave : `${color}1A` },
					]}
				>
					<Ionicons name={icono} size={22} color={color} />
				</View>
			)}
			<View
				style={[
					estilos.cuerpo,
					!ultima && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colores.borde },
				]}
			>
				<View style={estilos.textos}>
					<Texto variante="fuerte" numberOfLines={1}>
						{titulo}
					</Texto>
					{subtitulo === undefined ? null : (
						<Texto variante="pequeno" numberOfLines={2}>
							{subtitulo}
						</Texto>
					)}
				</View>
				{derecha}
				{onPress === undefined ? null : (
					<Ionicons name="chevron-forward" size={20} color={colores.textoSuave} />
				)}
			</View>
		</View>
	)
	if (onPress === undefined) return contenido(false)
	return (
		<Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={titulo}>
			{({ pressed }) => contenido(pressed)}
		</Pressable>
	)
}

const estilos = StyleSheet.create({
	fila: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m - ESPACIO.xs,
		paddingLeft: ESPACIO.m,
		minHeight: ALTO_TOQUE + 8,
	},
	icono: {
		width: 40,
		height: 40,
		borderRadius: RADIO.s + 4,
		alignItems: 'center',
		justifyContent: 'center',
	},
	cuerpo: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s,
		alignSelf: 'stretch',
		paddingVertical: ESPACIO.s + 4,
		paddingRight: ESPACIO.m,
	},
	textos: { flex: 1, gap: 2 },
})
