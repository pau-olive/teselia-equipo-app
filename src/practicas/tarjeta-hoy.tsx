import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { horasEs, nombreDia } from '@/practicas/formato'
import { Aviso, Boton, ESPACIO, Etiqueta, RADIO, Tarjeta, Texto, useColores } from '@/ui'

import type { HoyPracticas } from '@/api/practicas'

type Props = {
	hoy: HoyPracticas
	onApuntar: () => void
}

const conMayuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

// today: planned vs written down in two big boxes, a state pill and the big «Apuntar horas de hoy» button
export const TarjetaHoy = ({ hoy, onApuntar }: Props) => {
	const colores = useColores()
	const { fecha } = nombreDia(hoy.fecha)
	const apuntado = hoy.apuntadas > 0
	// still to do today → it asks for attention
	const pideAtencion = !apuntado && !hoy.validado

	const estado = hoy.validado
		? ({ texto: 'Validado', tono: 'exito' } as const)
		: apuntado
			? ({ texto: 'Por validar', tono: 'aviso' } as const)
			: ({ texto: 'Sin apuntar', tono: 'marca' } as const)

	return (
		<Tarjeta relleno="amplio" variante={pideAtencion ? 'destacada' : 'normal'}>
			<View>
				<View style={estilos.cabecera}>
					<Texto variante="titulo" accessibilityRole="header" style={estilos.flex}>
						Hoy
					</Texto>
					<Etiqueta texto={estado.texto} tono={estado.tono} punto />
				</View>
				<Texto variante="suave">{conMayuscula(fecha)}</Texto>
			</View>

			<View style={estilos.datos}>
				<Dato titulo="Previstas" valor={horasEs(hoy.previstas)} icono="calendar-outline" />
				<Dato
					titulo="Apuntadas"
					valor={horasEs(hoy.apuntadas)}
					icono="create-outline"
					resaltado={apuntado}
				/>
			</View>

			{hoy.validado ? (
				<Aviso tono="exito">Tu responsable ya ha validado las horas de hoy.</Aviso>
			) : (
				<Boton
					texto={apuntado ? 'Cambiar horas de hoy' : 'Apuntar horas de hoy'}
					icono={apuntado ? 'create-outline' : 'time-outline'}
					variante={apuntado ? 'secundario' : 'primario'}
					onPress={onApuntar}
				/>
			)}
		</Tarjeta>
	)
}

const Dato = ({
	titulo,
	valor,
	icono,
	resaltado = false,
}: {
	titulo: string
	valor: string
	icono: 'calendar-outline' | 'create-outline'
	resaltado?: boolean
}) => {
	const colores = useColores()
	return (
		<View
			style={[estilos.dato, { backgroundColor: colores.tarjeta, borderColor: colores.borde }]}
			accessible
			accessibilityLabel={`${titulo}: ${valor}`}
		>
			<View style={estilos.tituloDato}>
				<Ionicons name={icono} size={18} color={colores.textoSuave} />
				<Texto variante="pequeno">{titulo}</Texto>
			</View>
			<Texto variante="dato" style={[estilos.valor, resaltado && { color: colores.primario }]}>
				{valor}
			</Texto>
		</View>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	cabecera: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	datos: { flexDirection: 'row', gap: ESPACIO.s + 4 },
	dato: {
		flex: 1,
		gap: ESPACIO.xs,
		padding: ESPACIO.m,
		borderRadius: RADIO.m,
		borderWidth: 1,
	},
	tituloDato: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs + 2 },
	valor: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6 },
})
