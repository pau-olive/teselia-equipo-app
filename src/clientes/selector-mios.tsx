import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, View } from 'react-native'

import { ALTO_TOQUE, ESPACIO, RADIO, Texto, useColores, useSombra } from '@/ui'

type Props = {
	mios: boolean
	onCambiar: (mios: boolean) => void
}

const OPCIONES = [
	{ mios: true, texto: 'Mis clientes', icono: 'person', iconoApagado: 'person-outline' },
	{ mios: false, texto: 'Todos', icono: 'people', iconoApagado: 'people-outline' },
] as const

// segmentos grandes «Mis clientes» / «Todos»: caja gris suave con la opción activa en blanco
export const SelectorMios = ({ mios, onCambiar }: Props) => {
	const colores = useColores()
	const sombra = useSombra('suave')
	return (
		<View accessibilityRole="tablist" style={[estilos.caja, { backgroundColor: colores.superficieSuave }]}>
			{OPCIONES.map(opcion => {
				const activa = opcion.mios === mios
				const color = activa ? colores.primario : colores.textoSuave
				return (
					<Pressable
						key={opcion.texto}
						onPress={() => onCambiar(opcion.mios)}
						accessibilityRole="tab"
						accessibilityLabel={opcion.texto}
						accessibilityState={{ selected: activa }}
						style={({ pressed }) => [
							estilos.opcion,
							activa && [{ backgroundColor: colores.tarjeta }, sombra],
							pressed && !activa && { backgroundColor: colores.borde },
							pressed && estilos.pulsada,
						]}
					>
						<Ionicons name={activa ? opcion.icono : opcion.iconoApagado} size={20} color={color} />
						<Texto numberOfLines={1} style={[estilos.texto, { color }]}>
							{opcion.texto}
						</Texto>
					</Pressable>
				)
			})}
		</View>
	)
}

const estilos = StyleSheet.create({
	caja: {
		flexDirection: 'row',
		borderRadius: RADIO.s + 4,
		padding: ESPACIO.xs,
		gap: ESPACIO.xs,
	},
	opcion: {
		flex: 1,
		flexDirection: 'row',
		gap: ESPACIO.s,
		minHeight: ALTO_TOQUE - ESPACIO.s,
		borderRadius: RADIO.s + 2,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: ESPACIO.s,
	},
	texto: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
	pulsada: { transform: [{ scale: 0.98 }] },
})
