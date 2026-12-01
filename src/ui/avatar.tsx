import { StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { RADIO, useColores } from '@/ui/tema'

type Props = {
	// nombre completo: se pintan sus iniciales («Ana Gil» → «AG»)
	nombre: string
	// diámetro en px (40 por defecto)
	tamano?: number
	// 'marca' azul suave con letras azules · 'neutro' gris suave con letras grises
	tono?: 'marca' | 'neutro'
}

export const inicialesDe = (nombre: string): string => {
	const palabras = nombre
		.trim()
		.split(/\s+/)
		.filter(p => p !== '')
	if (palabras.length === 0) return '?'
	const primera = palabras[0]?.[0] ?? ''
	const segunda = palabras.length > 1 ? (palabras[palabras.length - 1]?.[0] ?? '') : ''
	return `${primera}${segunda}`.toUpperCase()
}

// círculo con las iniciales de una persona (autor de un mensaje, gestor asignado…)
export const Avatar = ({ nombre, tamano = 40, tono = 'marca' }: Props) => {
	const colores = useColores()
	const marca = tono === 'marca'
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				estilos.circulo,
				{
					width: tamano,
					height: tamano,
					backgroundColor: marca ? colores.primarioSuave : colores.superficieSuave,
				},
			]}
		>
			<Texto
				maxFontSizeMultiplier={1.2}
				style={{
					fontSize: Math.round(tamano * 0.38),
					lineHeight: Math.round(tamano * 0.5),
					fontWeight: '600',
					color: marca ? colores.primario : colores.textoSuave,
				}}
			>
				{inicialesDe(nombre)}
			</Texto>
		</View>
	)
}

const estilos = StyleSheet.create({
	circulo: { borderRadius: RADIO.total, alignItems: 'center', justifyContent: 'center' },
})
