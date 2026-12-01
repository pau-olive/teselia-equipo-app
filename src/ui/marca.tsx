import { Image, StyleSheet, Text, View } from 'react-native'

import { FUENTE, RADIO, useColores } from '@/ui/tema'

type Props = {
	// 'sobreAzul': insignia blanca + letras blancas (encima de la franja de color)
	// 'sobreClaro': insignia de color + letras en tinta (encima de fondo claro / tarjeta)
	fondo?: 'sobreAzul' | 'sobreClaro'
	// alto de la insignia; las letras escalan con él
	tamano?: number
}

// logotipo de la app: la insignia del cubo teselado + «TESELIA EQUIPO» («TESELIA» en negrita,
// el producto más fino y más claro)
export const Marca = ({ fondo = 'sobreClaro', tamano = 40 }: Props) => {
	const colores = useColores()
	const sobreAzul = fondo === 'sobreAzul'
	const letra = Math.round(tamano * 0.52)
	return (
		<View
			style={estilos.fila}
			accessible
			accessibilityRole="image"
			accessibilityLabel="Teselia Equipo"
		>
			<Image
				source={
					sobreAzul
						? require('../../assets/images/marca-insignia.png')
						: require('../../assets/images/marca-color.png')
				}
				style={{ width: tamano, height: tamano, borderRadius: RADIO.s }}
				accessibilityIgnoresInvertColors
			/>
			<Text style={[estilos.palabra, { fontSize: letra, lineHeight: letra * 1.15 }]}>
				<Text
					style={{
						fontFamily: FUENTE.negrita,
						color: sobreAzul ? colores.sobreCabecera : colores.texto,
					}}
				>
					TESELIA
				</Text>
				<Text
					style={{
						fontFamily: FUENTE.normal,
						color: sobreAzul ? colores.sobreCabeceraSuave : colores.primario,
					}}
				>
					{' EQUIPO'}
				</Text>
			</Text>
		</View>
	)
}

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
	palabra: { letterSpacing: -0.4 },
})
