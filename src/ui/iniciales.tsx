import { StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { RADIO, useColores } from '@/ui/tema'

type Props = {
	// nombre completo: se cogen las iniciales de las dos primeras palabras («María López» → «ML»)
	nombre: string | null
	// diámetro en px (por defecto 48)
	tamano?: number
	// 'suave' azul claro con letras azules (sobre tarjeta) · 'sobreAzul' blanco con letras de marca
	// (encima de la franja azul de una cabecera de ficha)
	variante?: 'suave' | 'sobreAzul'
}

export const inicialesDe = (nombre: string | null): string => {
	const palabras = (nombre ?? '').trim().split(/\s+/).filter(p => /[\p{L}\p{N}]/u.test(p))
	const letras = palabras
		.slice(0, 2)
		.map(p => p.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
		.join('')
	return letras === '' ? '?' : letras.toLocaleUpperCase('es-ES')
}

// círculo con las iniciales de una persona (cliente, gestor, autor de una nota)
export const Iniciales = ({ nombre, tamano = 48, variante = 'suave' }: Props) => {
	const colores = useColores()
	const sobreAzul = variante === 'sobreAzul'
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				estilos.circulo,
				{
					width: tamano,
					height: tamano,
					backgroundColor: sobreAzul ? colores.sobreCabecera : colores.primarioSuave,
				},
			]}
		>
			<Texto
				maxFontSizeMultiplier={1}
				style={{
					fontSize: Math.round(tamano * 0.38),
					lineHeight: Math.round(tamano * 0.5),
					fontWeight: '700',
					letterSpacing: -0.3,
					color: sobreAzul ? colores.marca : colores.primario,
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
