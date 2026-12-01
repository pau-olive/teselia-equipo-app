import { StyleSheet, Text } from 'react-native'

import { TAMANO, fuenteDe, useColores } from '@/ui/tema'

import type { TextProps, TextStyle } from 'react-native'

type Variante =
	| 'normal'
	| 'suave'
	| 'titulo'
	| 'subtitulo'
	| 'pequeno'
	// añadidas (opcionales)
	| 'tituloGrande'
	| 'fuerte'
	| 'dato'
	| 'enlace'

type Props = TextProps & { variante?: Variante }

// todo el texto de la app: pone la letra Inter con el peso que toque (también si la pantalla pasa
// fontWeight en `style`) y el color del tema
export const Texto = ({ variante = 'normal', style, maxFontSizeMultiplier = 1.5, ...resto }: Props) => {
	const colores = useColores()
	const color =
		variante === 'suave' || variante === 'pequeno'
			? colores.textoSuave
			: variante === 'enlace'
				? colores.primario
				: colores.texto
	const plano: TextStyle = StyleSheet.flatten([estilos[variante], { color }, style]) ?? {}
	const { fontWeight, ...sinPeso } = plano
	const fontFamily = plano.fontFamily ?? fuenteDe(fontWeight)
	return (
		<Text
			{...resto}
			maxFontSizeMultiplier={maxFontSizeMultiplier}
			style={[sinPeso, { fontFamily }]}
		/>
	)
}

const estilos = StyleSheet.create({
	normal: { fontSize: TAMANO.normal, lineHeight: 26 },
	suave: { fontSize: TAMANO.normal, lineHeight: 26 },
	pequeno: { fontSize: TAMANO.pequeno, lineHeight: 21 },
	fuerte: { fontSize: TAMANO.normal, lineHeight: 26, fontWeight: '600' },
	enlace: { fontSize: TAMANO.normal, lineHeight: 26, fontWeight: '600' },
	subtitulo: { fontSize: TAMANO.grande, lineHeight: 27, fontWeight: '600', letterSpacing: -0.2 },
	titulo: { fontSize: TAMANO.titulo, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6 },
	tituloGrande: {
		fontSize: TAMANO.tituloGrande,
		lineHeight: 38,
		fontWeight: '700',
		letterSpacing: -0.9,
	},
	// cifras (precios, horas, contadores): columnas alineadas
	dato: {
		fontSize: TAMANO.grande,
		lineHeight: 27,
		fontWeight: '600',
		fontVariant: ['tabular-nums'],
		letterSpacing: -0.2,
	},
})
