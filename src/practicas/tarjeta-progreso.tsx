import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { BarraProgreso } from '@/practicas/barra-progreso'
import { fechaLarga, horasEs, numeroEs } from '@/practicas/formato'
import { ESPACIO, Etiqueta, RADIO, TAMANO, Tarjeta, Texto, useColores } from '@/ui'

import type { ProgresoPracticas } from '@/api/practicas'

// the protagonist: huge %, «X de Y h», thick bar (validated solid + pending lighter) and the expected end
export const TarjetaProgreso = ({ progreso }: { progreso: ProgresoPracticas }) => {
	const colores = useColores()
	const porcentaje = Math.min(100, Math.max(0, Math.round(progreso.porcentaje)))
	const terminado = porcentaje >= 100
	const faltan = Math.max(0, progreso.objetivo - progreso.hechas)
	// validated share of the goal; the rest of the % (written down, not validated yet) goes lighter
	const parteValidada =
		progreso.objetivo > 0 ? Math.min(porcentaje, (progreso.validadas / progreso.objetivo) * 100) : 0
	const partePendiente = Math.max(0, porcentaje - parteValidada)

	return (
		<Tarjeta
			relleno="amplio"
			accessibilityLabel={`Llevas el ${porcentaje} por ciento de tus prácticas`}
		>
			<View style={estilos.cabecera}>
				<View style={[estilos.medallon, { backgroundColor: colores.primarioSuave }]}>
					<Ionicons name="school" size={24} color={colores.primario} />
				</View>
				<Texto variante="subtitulo" style={estilos.flex} accessibilityRole="header">
					Tu progreso
				</Texto>
				{terminado ? (
					<Etiqueta texto="Completadas" tono="exito" punto />
				) : progreso.perdidas > 0 ? (
					<Etiqueta texto={`${horasEs(progreso.perdidas)} perdidas`} tono="peligro" />
				) : null}
			</View>

			<View style={estilos.cifraPrincipal}>
				<Texto style={[estilos.porcentaje, { color: colores.primario }]}>
					{porcentaje}
					<Texto style={[estilos.simbolo, { color: colores.primario }]}> %</Texto>
				</Texto>
				<View style={estilos.horas}>
					<Texto variante="dato">
						{numeroEs(progreso.hechas)}
						<Texto variante="suave"> de {horasEs(progreso.objetivo)}</Texto>
					</Texto>
					{terminado ? null : (
						<Texto variante="pequeno">Te faltan {horasEs(faltan)}</Texto>
					)}
				</View>
			</View>

			<BarraProgreso
				alto={22}
				accessibilityLabel="Horas de prácticas hechas"
				tramos={[
					{ valor: parteValidada, color: colores.primario },
					{ valor: partePendiente, color: colores.primario, opacidad: 0.4 },
				]}
			/>

			<View style={estilos.cifras}>
				<Cifra titulo="Validadas" valor={progreso.validadas} color={colores.primario} />
				<Cifra titulo="Por validar" valor={progreso.pendientes} color={colores.primario} opacidad={0.4} />
			</View>

			{progreso.finPrevisto === null ? null : (
				<View style={[estilos.fin, { backgroundColor: colores.superficieSuave }]}>
					<Ionicons name="flag-outline" size={22} color={colores.primario} />
					<View style={estilos.flex}>
						<Texto variante="pequeno">{terminado ? 'Terminaste' : 'Fin previsto'}</Texto>
						<Texto variante="fuerte">{fechaLarga(progreso.finPrevisto)}</Texto>
					</View>
				</View>
			)}
		</Tarjeta>
	)
}

const Cifra = ({
	titulo,
	valor,
	color,
	opacidad = 1,
}: {
	titulo: string
	valor: number
	color: string
	opacidad?: number
}) => (
	<View style={estilos.cifra}>
		<View style={[estilos.punto, { backgroundColor: color, opacity: opacidad }]} />
		<View>
			<Texto variante="dato">{horasEs(valor)}</Texto>
			<Texto variante="pequeno">{titulo}</Texto>
		</View>
	</View>
)

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	cabecera: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s + 4 },
	medallon: {
		width: 44,
		height: 44,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	cifraPrincipal: {
		flexDirection: 'row',
		alignItems: 'flex-end',
		justifyContent: 'space-between',
		flexWrap: 'wrap',
		gap: ESPACIO.s,
	},
	porcentaje: {
		fontSize: TAMANO.tituloGrande * 2,
		lineHeight: TAMANO.tituloGrande * 2 + 6,
		fontWeight: '700',
		letterSpacing: -2,
		fontVariant: ['tabular-nums'],
	},
	simbolo: { fontSize: TAMANO.titulo, lineHeight: 32, fontWeight: '600', letterSpacing: 0 },
	horas: { alignItems: 'flex-end', paddingBottom: ESPACIO.s, flexShrink: 1 },
	cifras: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.l },
	cifra: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.s },
	punto: { width: 12, height: 12, borderRadius: RADIO.total, marginTop: 8 },
	fin: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 4,
		padding: ESPACIO.m,
		borderRadius: RADIO.m,
	},
})
