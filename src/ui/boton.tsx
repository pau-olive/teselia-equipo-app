import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { ALTO_TOQUE, ESPACIO, FUENTE, RADIO, useColores, useSombra } from '@/ui/tema'

import type { ComponentProps } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

// primario: la acción de la pantalla (color de marca, una por pantalla)
// secundario: alternativa (blanco con borde)
// peligro: borrar / cancelar algo serio (rojo suave)
// fantasma: acción menor sin caja (enlaces tipo «Ver todo»)
// claro: botón blanco para ponerlo encima de una franja azul de marca
type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma' | 'claro'

type Props = {
	texto: string
	onPress: () => void
	variante?: Variante
	icono?: ComponentProps<typeof Ionicons>['name']
	// icono al final (p. ej. 'arrow-forward' en un CTA de avance)
	iconoFinal?: ComponentProps<typeof Ionicons>['name']
	cargando?: boolean
	desactivado?: boolean
	// 'compacto' (44 px) solo para botones dentro de una fila o tarjeta; por defecto 56 px
	tamano?: 'normal' | 'compacto'
	// false = ancho de su contenido en vez de ocupar toda la fila
	ancho?: boolean
	style?: StyleProp<ViewStyle>
}

// botón grande a todo lo ancho: una acción clara por toque
export const Boton = ({
	texto,
	onPress,
	variante = 'primario',
	icono,
	iconoFinal,
	cargando = false,
	desactivado = false,
	tamano = 'normal',
	ancho = true,
	style,
}: Props) => {
	const colores = useColores()
	const sombra = useSombra('suave')
	const inactivo = desactivado || cargando

	const aspecto: Record<Variante, { fondo: string; pulsado: string; borde: string; color: string }> = {
		primario: {
			fondo: colores.primario,
			pulsado: colores.primarioPulsado,
			borde: colores.primario,
			color: colores.sobrePrimario,
		},
		secundario: {
			fondo: colores.tarjeta,
			pulsado: colores.superficieSuave,
			borde: colores.bordeFuerte,
			color: colores.texto,
		},
		peligro: {
			fondo: colores.peligroSuave,
			pulsado: colores.peligroSuave,
			borde: colores.peligroSuave,
			color: colores.peligro,
		},
		fantasma: {
			fondo: 'transparent',
			pulsado: colores.primarioSuave,
			borde: 'transparent',
			color: colores.primario,
		},
		claro: {
			fondo: '#FFFFFF',
			pulsado: '#E2F3F7',
			borde: '#FFFFFF',
			color: colores.marca,
		},
	}
	const a = aspecto[variante]
	const conSombra = variante === 'primario' || variante === 'secundario'

	return (
		<Pressable
			onPress={onPress}
			disabled={inactivo}
			accessibilityRole="button"
			accessibilityLabel={texto}
			accessibilityState={{ disabled: inactivo, busy: cargando }}
			style={({ pressed }) => [
				estilos.boton,
				tamano === 'compacto' && estilos.compacto,
				ancho ? estilos.ancho : estilos.ajustado,
				{ backgroundColor: pressed ? a.pulsado : a.fondo, borderColor: a.borde },
				conSombra && !inactivo && sombra,
				pressed && estilos.pulsado,
				inactivo && estilos.inactivo,
				style,
			]}
		>
			{cargando ? (
				<ActivityIndicator color={a.color} />
			) : (
				<View style={estilos.fila}>
					{icono === undefined ? null : <Ionicons name={icono} size={22} color={a.color} />}
					<Texto
						numberOfLines={1}
						style={[
							estilos.texto,
							tamano === 'compacto' && estilos.textoCompacto,
							{ color: a.color },
						]}
					>
						{texto}
					</Texto>
					{iconoFinal === undefined ? null : (
						<Ionicons name={iconoFinal} size={20} color={a.color} />
					)}
				</View>
			)}
		</Pressable>
	)
}

const estilos = StyleSheet.create({
	boton: {
		minHeight: ALTO_TOQUE,
		borderRadius: RADIO.s,
		borderWidth: 1,
		paddingHorizontal: ESPACIO.l,
		alignItems: 'center',
		justifyContent: 'center',
	},
	compacto: { minHeight: 44, paddingHorizontal: ESPACIO.m },
	ancho: { alignSelf: 'stretch' },
	ajustado: { alignSelf: 'flex-start' },
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	texto: { fontSize: 18, lineHeight: 24, fontFamily: FUENTE.semi, letterSpacing: -0.1 },
	textoCompacto: { fontSize: 16, lineHeight: 22 },
	pulsado: { transform: [{ scale: 0.985 }] },
	inactivo: { opacity: 0.45 },
})
