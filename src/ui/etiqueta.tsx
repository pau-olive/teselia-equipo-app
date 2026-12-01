import { StyleSheet, View } from 'react-native'

import { Texto } from '@/ui/texto'
import { ESPACIO, RADIO, useColores } from '@/ui/tema'

type Tono = 'neutro' | 'marca' | 'exito' | 'peligro' | 'aviso'

type Props = {
	texto: string
	tono?: Tono
	// punto de color delante (estado «en vivo», no leído…)
	punto?: boolean
}

// píldora pequeña para estados y fases («Nuevo», «Visita», «Hecha»…). Caja normal, sin mayúsculas.
export const Etiqueta = ({ texto, tono = 'neutro', punto = false }: Props) => {
	const colores = useColores()
	const aspecto = {
		neutro: { fondo: colores.superficieSuave, color: colores.textoSuave },
		marca: { fondo: colores.primarioSuave, color: colores.primario },
		exito: { fondo: colores.exitoSuave, color: colores.exito },
		peligro: { fondo: colores.peligroSuave, color: colores.peligro },
		aviso: { fondo: colores.avisoSuave, color: colores.aviso },
	}[tono]
	return (
		<View style={[estilos.pildora, { backgroundColor: aspecto.fondo }]}>
			{punto ? <View style={[estilos.punto, { backgroundColor: aspecto.color }]} /> : null}
			<Texto numberOfLines={1} style={[estilos.texto, { color: aspecto.color }]}>
				{texto}
			</Texto>
		</View>
	)
}

const estilos = StyleSheet.create({
	pildora: {
		flexDirection: 'row',
		alignItems: 'center',
		alignSelf: 'flex-start',
		gap: ESPACIO.xs + 2,
		paddingHorizontal: ESPACIO.s + 2,
		paddingVertical: ESPACIO.xs,
		borderRadius: RADIO.total,
	},
	punto: { width: 8, height: 8, borderRadius: RADIO.total },
	texto: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
})
