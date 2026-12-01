import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { ALTO_TOQUE, ESPACIO, FUENTE, RADIO, TAMANO, useColores } from '@/ui/tema'

import type { ComponentProps } from 'react'
import type { TextInputProps } from 'react-native'

type Props = Omit<TextInputProps, 'style'> & {
	etiqueta: string
	error?: string | null
	// opcionales
	icono?: ComponentProps<typeof Ionicons>['name']
	// texto de ayuda gris debajo (se oculta si hay error)
	ayuda?: string
}

// campo con etiqueta encima, borde azul al escribir y línea de error debajo.
// Con secureTextEntry lleva el ojo para ver la contraseña.
export const Campo = ({
	etiqueta,
	error,
	multiline,
	icono,
	ayuda,
	secureTextEntry,
	onFocus,
	onBlur,
	editable,
	...resto
}: Props) => {
	const colores = useColores()
	const [enfocado, setEnfocado] = useState(false)
	const [verClave, setVerClave] = useState(false)
	const hayError = error !== undefined && error !== null && error !== ''
	const esClave = secureTextEntry === true
	const bloqueado = editable === false

	const colorBorde = hayError ? colores.peligro : enfocado ? colores.primario : colores.bordeFuerte

	return (
		<View style={estilos.bloque}>
			<Texto style={[estilos.etiqueta, { color: colores.texto }]}>{etiqueta}</Texto>
			<View
				style={[
					estilos.caja,
					multiline === true && estilos.cajaMultilinea,
					{
						backgroundColor: bloqueado ? colores.superficieSuave : colores.tarjeta,
						borderColor: colorBorde,
					},
					enfocado && !hayError && { boxShadow: `0 0 0 3px ${colores.primarioSuave}` },
				]}
			>
				{icono === undefined ? null : (
					<Ionicons
						name={icono}
						size={22}
						color={enfocado ? colores.primario : colores.textoSuave}
						style={multiline === true ? estilos.iconoArriba : undefined}
					/>
				)}
				<TextInput
					{...resto}
					editable={editable}
					multiline={multiline}
					secureTextEntry={esClave && !verClave}
					accessibilityLabel={etiqueta}
					placeholderTextColor={colores.textoSuave}
					selectionColor={colores.primario}
					cursorColor={colores.primario}
					onFocus={e => {
						setEnfocado(true)
						onFocus?.(e)
					}}
					onBlur={e => {
						setEnfocado(false)
						onBlur?.(e)
					}}
					style={[
						estilos.campo,
						multiline === true && estilos.multilinea,
						{ color: colores.texto },
					]}
				/>
				{esClave ? (
					<Pressable
						onPress={() => setVerClave(v => !v)}
						accessibilityRole="button"
						accessibilityLabel={verClave ? 'Ocultar contraseña' : 'Ver contraseña'}
						hitSlop={12}
						style={estilos.ojo}
					>
						<Ionicons
							name={verClave ? 'eye-off-outline' : 'eye-outline'}
							size={22}
							color={colores.textoSuave}
						/>
					</Pressable>
				) : null}
			</View>
			{hayError ? (
				<View style={estilos.lineaError}>
					<Ionicons name="alert-circle" size={18} color={colores.peligro} />
					<Texto variante="pequeno" style={[estilos.textoError, { color: colores.peligro }]}>
						{error}
					</Texto>
				</View>
			) : ayuda === undefined ? null : (
				<Texto variante="pequeno">{ayuda}</Texto>
			)}
		</View>
	)
}

const estilos = StyleSheet.create({
	bloque: { gap: ESPACIO.s, alignSelf: 'stretch' },
	etiqueta: { fontSize: TAMANO.pequeno, lineHeight: 20, fontWeight: '500' },
	caja: {
		minHeight: ALTO_TOQUE,
		borderWidth: 1,
		borderRadius: RADIO.s,
		paddingHorizontal: ESPACIO.m,
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 4,
	},
	cajaMultilinea: { alignItems: 'flex-start' },
	iconoArriba: { marginTop: ESPACIO.m },
	campo: {
		flex: 1,
		minWidth: 0,
		alignSelf: 'stretch',
		fontSize: TAMANO.grande - 2,
		fontFamily: FUENTE.normal,
		paddingVertical: 0,
	},
	multilinea: { minHeight: 120, paddingVertical: ESPACIO.m, textAlignVertical: 'top' },
	ojo: { padding: ESPACIO.xs },
	lineaError: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.xs + 2 },
	textoError: { flex: 1, fontWeight: '500' },
})
