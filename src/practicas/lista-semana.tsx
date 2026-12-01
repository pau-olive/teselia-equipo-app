import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, View } from 'react-native'

import { hoyMadrid, horasEs, nombreDia, numeroEs } from '@/practicas/formato'
import { ALTO_TOQUE, ESPACIO, Etiqueta, RADIO, Seccion, Tarjeta, Texto, useColores } from '@/ui'

import type { DiaPracticas } from '@/api/practicas'
import type { Colores } from '@/ui'
import type { ComponentProps } from 'react'

type Props = {
	semana: DiaPracticas[]
	// tap a past/today day that is not validated yet to write its hours
	onApuntar: (dia: DiaPracticas) => void
}

type Tono = 'neutro' | 'marca' | 'exito' | 'peligro' | 'aviso'
type NombreIcono = ComponentProps<typeof Ionicons>['name']
type Estado = { texto: string | null; tono: Tono; icono: NombreIcono }

const estadoDe = (dia: DiaPracticas, hoy: string): Estado => {
	if (dia.ausencia !== null) {
		return dia.ausencia.justificada
			? { texto: 'Ausencia justificada', tono: 'neutro', icono: 'remove-circle' }
			: { texto: 'Ausencia', tono: 'peligro', icono: 'close-circle' }
	}
	if (dia.validado) return { texto: 'Validado', tono: 'exito', icono: 'checkmark-circle' }
	if (dia.apuntadas > 0) return { texto: 'Por validar', tono: 'aviso', icono: 'time' }
	if (dia.previstas > 0 && dia.fecha < hoy) {
		return { texto: 'Sin apuntar', tono: 'peligro', icono: 'alert-circle' }
	}
	if (dia.fecha === hoy) return { texto: 'Hoy', tono: 'marca', icono: 'today' }
	if (dia.previstas > 0) return { texto: null, tono: 'neutro', icono: 'ellipse-outline' }
	return { texto: 'Libre', tono: 'neutro', icono: 'cafe-outline' }
}

const colorDe = (tono: Tono, colores: Colores): { color: string; fondo: string } =>
	({
		neutro: { color: colores.textoSuave, fondo: colores.superficieSuave },
		marca: { color: colores.primario, fondo: colores.primarioSuave },
		exito: { color: colores.exito, fondo: colores.exitoSuave },
		peligro: { color: colores.peligro, fondo: colores.peligroSuave },
		aviso: { color: colores.aviso, fondo: colores.avisoSuave },
	})[tono]

// this week as a list of days: status icon (validated tick, pending, absence…), hours and a state pill
export const ListaSemana = ({ semana, onApuntar }: Props) => {
	const colores = useColores()
	const hoy = hoyMadrid()
	const apuntadas = semana.reduce((s, d) => s + d.apuntadas, 0)
	const previstas = semana.reduce((s, d) => s + d.previstas, 0)

	return (
		<Seccion titulo="Esta semana">
			<Tarjeta style={estilos.grupo}>
				<View style={[estilos.resumen, { borderBottomColor: colores.borde }]}>
					<Texto variante="suave" style={estilos.flex}>
						Apuntadas
					</Texto>
					<Texto variante="dato">
						{numeroEs(apuntadas)}
						<Texto variante="suave"> de {horasEs(previstas)}</Texto>
					</Texto>
				</View>
				{semana.map((dia, i) => (
					<FilaDia
						key={dia.fecha}
						dia={dia}
						hoy={hoy}
						ultima={i === semana.length - 1}
						onApuntar={onApuntar}
					/>
				))}
			</Tarjeta>
			<Texto variante="pequeno">Toca un día sin validar para apuntar sus horas.</Texto>
		</Seccion>
	)
}

const FilaDia = ({
	dia,
	hoy,
	ultima,
	onApuntar,
}: {
	dia: DiaPracticas
	hoy: string
	ultima: boolean
	onApuntar: (dia: DiaPracticas) => void
}) => {
	const colores = useColores()
	const { principal, fecha } = nombreDia(dia.fecha)
	const estado = estadoDe(dia, hoy)
	const { color, fondo } = colorDe(estado.tono, colores)
	const sePuedeApuntar = !dia.validado && dia.ausencia === null && dia.fecha <= hoy
	const esHoy = dia.fecha === hoy
	const futuro = dia.fecha > hoy

	const contenido = (pulsada: boolean) => (
		<View
			style={[
				estilos.fila,
				!ultima && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colores.borde },
				{ backgroundColor: pulsada ? colores.superficieSuave : esHoy ? colores.primarioSuave : 'transparent' },
			]}
		>
			<View style={[estilos.icono, { backgroundColor: fondo }]}>
				<Ionicons name={estado.icono} size={24} color={color} />
			</View>
			<View style={[estilos.flex, estilos.textos]}>
				<Texto
					variante="fuerte"
					numberOfLines={1}
					style={esHoy ? { color: colores.primario } : futuro ? { color: colores.textoSuave } : undefined}
				>
					{principal}
				</Texto>
				<Texto variante="pequeno" numberOfLines={1}>
					{fecha}
				</Texto>
				{estado.texto === null || estado.tono === 'marca' ? null : (
					<Etiqueta texto={estado.texto} tono={estado.tono} />
				)}
			</View>
			<Texto variante="dato" style={futuro ? { color: colores.textoSuave } : undefined}>
				{numeroEs(dia.apuntadas)}
				<Texto variante="pequeno"> / {horasEs(dia.previstas)}</Texto>
			</Texto>
			{sePuedeApuntar ? (
				<Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
			) : (
				<View style={estilos.hueco} />
			)}
		</View>
	)

	if (!sePuedeApuntar) {
		return (
			<View
				accessible
				accessibilityLabel={`${principal} ${fecha}: ${horasEs(dia.apuntadas)} de ${horasEs(dia.previstas)}. ${estado.texto ?? ''}`}
			>
				{contenido(false)}
			</View>
		)
	}
	return (
		<Pressable
			onPress={() => onApuntar(dia)}
			accessibilityRole="button"
			accessibilityLabel={`${principal} ${fecha}: ${horasEs(dia.apuntadas)} de ${horasEs(dia.previstas)}. ${estado.texto ?? ''}. Toca para apuntar horas`}
		>
			{({ pressed }) => contenido(pressed)}
		</Pressable>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	grupo: { padding: 0, gap: 0, overflow: 'hidden' },
	resumen: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m,
		paddingHorizontal: ESPACIO.m,
		paddingVertical: ESPACIO.s + 4,
		borderBottomWidth: StyleSheet.hairlineWidth,
	},
	fila: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 4,
		paddingHorizontal: ESPACIO.m,
		paddingVertical: ESPACIO.s + 4,
		minHeight: ALTO_TOQUE + 16,
	},
	icono: {
		width: 44,
		height: 44,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	textos: { gap: 2, alignItems: 'flex-start' },
	hueco: { width: 22 },
})
