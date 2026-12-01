import { StyleSheet, View } from 'react-native'

import { horaCorta } from '@/components/soporte/fecha'
import { ESPACIO, RADIO, Texto, useColores } from '@/ui'
import { Avatar } from '@/ui/avatar'

import type { MensajeSoporte } from '@/api'

type Props = {
	mensaje: MensajeSoporte
	// primero de una racha del mismo autor: lleva su nombre y más aire arriba
	primero: boolean
	// último de la racha: lleva el avatar y el «pico» de la burbuja
	ultimo: boolean
}

const AVATAR = 36

// burbuja de chat: las mías a la derecha en color de marca; las del equipo de soporte a la izquierda,
// blancas, con el avatar de iniciales y el nombre arriba
export const Burbuja = ({ mensaje, primero, ultimo }: Props) => {
	const colores = useColores()
	const hora = horaCorta(mensaje.fecha)

	if (mensaje.mio) {
		return (
			<View
				style={[estilos.fila, estilos.derecha, primero && estilos.aire]}
				accessibilityLabel={`Tú, ${hora}: ${mensaje.texto}`}
			>
				<View
					style={[
						estilos.burbuja,
						{ backgroundColor: colores.primario },
						ultimo && { borderBottomRightRadius: RADIO.s },
					]}
				>
					<Texto selectable style={{ color: colores.sobrePrimario }}>
						{mensaje.texto}
					</Texto>
					<Texto variante="pequeno" style={[estilos.hora, { color: colores.sobreCabeceraSuave }]}>
						{hora}
					</Texto>
				</View>
			</View>
		)
	}

	return (
		<View
			style={[estilos.fila, estilos.izquierda, primero && estilos.aire]}
			accessibilityLabel={`${mensaje.autor}, ${hora}: ${mensaje.texto}`}
		>
			<View style={estilos.hueco}>{ultimo ? <Avatar nombre={mensaje.autor} tamano={AVATAR} /> : null}</View>
			<View
				style={[
					estilos.burbuja,
					estilos.otra,
					{ backgroundColor: colores.tarjeta, borderColor: colores.borde },
					ultimo && { borderBottomLeftRadius: RADIO.s },
				]}
			>
				{primero ? (
					<Texto variante="pequeno" numberOfLines={1} style={[estilos.autor, { color: colores.primario }]}>
						{mensaje.autor}
					</Texto>
				) : null}
				<Texto selectable>{mensaje.texto}</Texto>
				<Texto variante="pequeno" style={estilos.hora}>
					{hora}
				</Texto>
			</View>
		</View>
	)
}

// «Hoy», «Ayer», «Miércoles, 5 de noviembre» entre mensajes de días distintos
export const SeparadorDia = ({ texto }: { texto: string }) => {
	const colores = useColores()
	return (
		<View style={estilos.separador} accessibilityRole="header">
			<View style={[estilos.pildoraDia, { backgroundColor: colores.superficieSuave }]}>
				<Texto variante="pequeno" style={estilos.textoDia}>
					{texto}
				</Texto>
			</View>
		</View>
	)
}

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'flex-end', gap: ESPACIO.s, marginTop: 3 },
	aire: { marginTop: ESPACIO.m - ESPACIO.xs },
	derecha: { justifyContent: 'flex-end', paddingLeft: ESPACIO.xxl },
	izquierda: { justifyContent: 'flex-start', paddingRight: ESPACIO.xl },
	hueco: { width: AVATAR },
	burbuja: {
		flexShrink: 1,
		borderRadius: RADIO.l,
		paddingHorizontal: ESPACIO.m,
		paddingTop: ESPACIO.s + 2,
		paddingBottom: ESPACIO.s,
		gap: 2,
	},
	otra: { borderWidth: 1 },
	autor: { fontWeight: '600' },
	hora: { alignSelf: 'flex-end', fontSize: 13, lineHeight: 18 },
	separador: { alignItems: 'center', marginTop: ESPACIO.l, marginBottom: ESPACIO.xs },
	pildoraDia: {
		borderRadius: RADIO.total,
		paddingHorizontal: ESPACIO.m - ESPACIO.xs,
		paddingVertical: ESPACIO.xs,
	},
	textoDia: { fontWeight: '500' },
})
