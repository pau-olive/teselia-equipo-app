import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { Boton } from '@/ui/boton'
import { Texto } from '@/ui/texto'
import { ESPACIO, RADIO, useColores } from '@/ui/tema'

import type { ComponentProps } from 'react'

type NombreIcono = ComponentProps<typeof Ionicons>['name']

// círculo suave con el icono del estado (vacío, error…)
const Medallon = ({ icono, color, fondo }: { icono: NombreIcono; color: string; fondo: string }) => (
	<View style={[estilos.medallon, { backgroundColor: fondo }]}>
		<Ionicons name={icono} size={40} color={color} />
	</View>
)

export const Cargando = ({ texto = 'Cargando…' }: { texto?: string }) => {
	const colores = useColores()
	return (
		<View style={estilos.centro} accessibilityLabel={texto} accessibilityRole="progressbar">
			<ActivityIndicator size="large" color={colores.primario} />
			<Texto variante="suave" style={estilos.centrado}>
				{texto}
			</Texto>
		</View>
	)
}

type PropsVacio = {
	titulo: string
	texto?: string
	icono?: NombreIcono
	accion?: { texto: string; onPress: () => void }
}

export const EstadoVacio = ({ titulo, texto, icono = 'file-tray-outline', accion }: PropsVacio) => {
	const colores = useColores()
	return (
		<View style={estilos.centro}>
			<Medallon icono={icono} color={colores.primario} fondo={colores.primarioSuave} />
			<View style={estilos.textos}>
				<Texto variante="subtitulo" style={estilos.centrado}>
					{titulo}
				</Texto>
				{texto === undefined ? null : (
					<Texto variante="suave" style={estilos.centrado}>
						{texto}
					</Texto>
				)}
			</View>
			{accion === undefined ? null : (
				<View style={estilos.accion}>
					<Boton texto={accion.texto} onPress={accion.onPress} />
				</View>
			)}
		</View>
	)
}

type PropsError = {
	mensaje?: string
	onReintentar: () => void
}

export const EstadoError = ({
	mensaje = 'No se ha podido cargar. Revisa la conexión.',
	onReintentar,
}: PropsError) => {
	const colores = useColores()
	return (
		<View style={estilos.centro} accessibilityRole="alert">
			<Medallon icono="cloud-offline-outline" color={colores.peligro} fondo={colores.peligroSuave} />
			<View style={estilos.textos}>
				<Texto variante="subtitulo" style={estilos.centrado}>
					Algo ha fallado
				</Texto>
				<Texto variante="suave" style={estilos.centrado}>
					{mensaje}
				</Texto>
			</View>
			<View style={estilos.accion}>
				<Boton texto="Reintentar" icono="refresh" onPress={onReintentar} />
			</View>
		</View>
	)
}

const estilos = StyleSheet.create({
	centro: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: ESPACIO.l,
		paddingVertical: ESPACIO.xl,
		gap: ESPACIO.l,
	},
	medallon: {
		width: 88,
		height: 88,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	textos: { gap: ESPACIO.s, maxWidth: 340 },
	centrado: { textAlign: 'center' },
	accion: { alignSelf: 'stretch', maxWidth: 420, width: '100%' },
})
