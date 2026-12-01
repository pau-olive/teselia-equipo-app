import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { ESPACIO, RADIO, useColores } from '@/ui/tema'

import type { ReactNode } from 'react'

type Tono = 'error' | 'info' | 'exito' | 'aviso'

type Props = {
	children: ReactNode
	tono?: Tono
	titulo?: string
}

// recuadro de mensaje dentro de una pantalla (error de un formulario, «guardado», un aviso…).
// Para pantallas enteras sin datos usa EstadoError / EstadoVacio.
export const Aviso = ({ children, tono = 'info', titulo }: Props) => {
	const colores = useColores()
	const aspecto = {
		error: { fondo: colores.peligroSuave, color: colores.peligro, icono: 'alert-circle' },
		info: { fondo: colores.primarioSuave, color: colores.primario, icono: 'information-circle' },
		exito: { fondo: colores.exitoSuave, color: colores.exito, icono: 'checkmark-circle' },
		aviso: { fondo: colores.avisoSuave, color: colores.aviso, icono: 'warning' },
	} as const
	const a = aspecto[tono]
	return (
		<View
			style={[estilos.caja, { backgroundColor: a.fondo, borderLeftColor: a.color }]}
			accessibilityRole={tono === 'error' ? 'alert' : undefined}
		>
			<Ionicons name={a.icono} size={22} color={a.color} style={estilos.icono} />
			<View style={estilos.textos}>
				{titulo === undefined ? null : (
					<Texto variante="fuerte" style={{ color: a.color }}>
						{titulo}
					</Texto>
				)}
				{typeof children === 'string' ? (
					<Texto style={{ color: colores.texto }}>{children}</Texto>
				) : (
					children
				)}
			</View>
		</View>
	)
}

const estilos = StyleSheet.create({
	caja: {
		flexDirection: 'row',
		gap: ESPACIO.s + 4,
		padding: ESPACIO.m,
		borderRadius: RADIO.s,
		borderLeftWidth: 4,
		alignSelf: 'stretch',
	},
	icono: { marginTop: 2 },
	textos: { flex: 1, gap: ESPACIO.xs },
})
