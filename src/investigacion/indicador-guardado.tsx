import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { ESPACIO, Texto, useColores } from '@/ui'

import type { EstadoGuardado } from '@/investigacion/use-guardado-automatico'

// va en la cabecera azul: «Guardando…» / «Guardado» / «Sin guardar»
export const IndicadorGuardado = ({ estado }: { estado: EstadoGuardado }) => {
	const colores = useColores()
	if (estado === 'reposo') return null
	const color = colores.sobreCabecera
	let contenido
	if (estado === 'guardado') {
		contenido = (
			<>
				<Ionicons name="checkmark-circle" size={20} color={color} />
				<Texto variante="pequeno" style={[estilos.texto, { color }]}>
					Guardado
				</Texto>
			</>
		)
	} else if (estado === 'error') {
		contenido = (
			<>
				<Ionicons name="alert-circle" size={20} color={color} />
				<Texto variante="pequeno" style={[estilos.texto, { color }]}>
					Sin guardar
				</Texto>
			</>
		)
	} else {
		contenido = (
			<>
				<ActivityIndicator size="small" color={color} />
				<Texto variante="pequeno" style={[estilos.texto, { color: colores.sobreCabeceraSuave }]}>
					Guardando…
				</Texto>
			</>
		)
	}
	return (
		<View style={estilos.fila} accessibilityLiveRegion="polite" accessible>
			{contenido}
		</View>
	)
}

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs + 2, paddingLeft: ESPACIO.xs, paddingRight: ESPACIO.s },
	texto: { fontWeight: '600' },
})
