import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native'

import { ALTO_TOQUE, ESPACIO, FUENTE, RADIO, TAMANO, useColores, useSombra } from '@/ui'

type Props = {
	valor: string
	onCambiar: (texto: string) => void
	onEnviar: () => void
	enviando: boolean
}

// barra fija de abajo del chat: campo redondeado que crece con el texto + botón redondo de enviar
export const CajaEscribir = ({ valor, onCambiar, onEnviar, enviando }: Props) => {
	const colores = useColores()
	const sombra = useSombra('media')
	const [enfocado, setEnfocado] = useState(false)
	const puedeEnviar = valor.trim() !== '' && !enviando

	return (
		<View style={[estilos.barra, { backgroundColor: colores.tarjeta, borderTopColor: colores.borde }]}>
			<TextInput
				value={valor}
				onChangeText={onCambiar}
				onFocus={() => setEnfocado(true)}
				onBlur={() => setEnfocado(false)}
				placeholder="Escribe un mensaje…"
				placeholderTextColor={colores.textoSuave}
				selectionColor={colores.primario}
				accessibilityLabel="Escribe un mensaje"
				multiline
				maxLength={5000}
				maxFontSizeMultiplier={1.5}
				// web: a textarea starts at 2 rows; on the phone it grows from one line by itself
				{...(Platform.OS === 'web' ? { numberOfLines: 1 } : {})}
				style={[
					estilos.entrada,
					{
						color: colores.texto,
						backgroundColor: enfocado ? colores.tarjeta : colores.superficieSuave,
						borderColor: enfocado ? colores.primario : colores.borde,
					},
				]}
			/>
			<Pressable
				onPress={onEnviar}
				disabled={!puedeEnviar}
				hitSlop={4}
				accessibilityRole="button"
				accessibilityLabel="Enviar mensaje"
				accessibilityState={{ disabled: !puedeEnviar, busy: enviando }}
				style={({ pressed }) => [
					estilos.enviar,
					puedeEnviar || enviando
						? [{ backgroundColor: pressed ? colores.primarioPulsado : colores.primario }, sombra]
						: { backgroundColor: colores.superficieSuave },
					pressed && estilos.pulsado,
				]}
			>
				{enviando ? (
					<ActivityIndicator color={colores.sobrePrimario} />
				) : (
					<Ionicons
						name="send"
						size={22}
						color={puedeEnviar ? colores.sobrePrimario : colores.textoSuave}
						style={estilos.icono}
					/>
				)}
			</Pressable>
		</View>
	)
}

const estilos = StyleSheet.create({
	barra: {
		flexDirection: 'row',
		alignItems: 'flex-end',
		gap: ESPACIO.s + 2,
		paddingHorizontal: ESPACIO.m,
		paddingTop: ESPACIO.s + 2,
		paddingBottom: ESPACIO.s + 2,
		borderTopWidth: 1,
	},
	entrada: {
		flex: 1,
		minHeight: ALTO_TOQUE,
		maxHeight: 160,
		borderWidth: 1.5,
		borderRadius: ALTO_TOQUE / 2,
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: 15,
		paddingBottom: 15,
		fontSize: TAMANO.normal,
		lineHeight: 24,
		fontFamily: FUENTE.normal,
		// web only: the border already marks the focus
		...(Platform.OS === 'web' ? { outlineWidth: 0 } : {}),
	},
	enviar: {
		width: ALTO_TOQUE,
		height: ALTO_TOQUE,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	// el avión de papel pesa a la izquierda: se centra a ojo
	icono: { marginLeft: 3 },
	pulsado: { transform: [{ scale: 0.92 }] },
})
