import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { horaDe } from '@/calendario/fechas'
import { tipoDe } from '@/calendario/tipos'
import { ESPACIO, RADIO, TAMANO, Tarjeta, Texto, useColores } from '@/ui'
import { useCategorias } from '@/ui/categorias'

import type { EventoAgenda } from '@/api/calendario'

type Props = {
	evento: EventoAgenda
	// set only when the event has a client: opens their file
	onPress?: () => void
	// first / last of its day: the time line starts at / ends on this node
	primero?: boolean
	ultimo?: boolean
}

// ancho de la columna de la hora y del carril de la línea de tiempo (también los usa el esqueleto)
export const ANCHO_HORA = 62
export const ANCHO_CARRIL = 40

// one agenda row on the time line: big time on the left, coloured node with the type icon,
// card with type, title and client
export const FilaEvento = ({ evento, onPress, primero = false, ultimo = false }: Props) => {
	const colores = useColores()
	const categorias = useCategorias()
	const tipo = tipoDe(evento.tipo)
	const color = categorias[tipo.categoria]
	const inicio = horaDe(evento.inicio)
	const fin = evento.fin === null ? null : horaDe(evento.fin)
	const todoElDia = evento.todoElDia === true || inicio === null
	const conFin = !todoElDia && fin !== null && fin !== inicio
	const hora = todoElDia ? 'Todo el día' : conFin ? `${inicio} – ${fin}` : inicio

	return (
		<View style={estilos.fila}>
			{/* hora destacada */}
			<View style={estilos.columnaHora}>
				{todoElDia ? (
					<Texto variante="pequeno" style={[estilos.todoElDia, { color: colores.texto }]}>
						Todo el día
					</Texto>
				) : (
					<>
						<Texto variante="dato" style={estilos.hora}>
							{inicio}
						</Texto>
						{conFin ? (
							<Texto variante="pequeno" style={estilos.horaFin}>
								{fin}
							</Texto>
						) : null}
					</>
				)}
			</View>

			{/* línea de tiempo con el nodo del tipo */}
			<View style={estilos.carril}>
				<View
					style={[
						estilos.linea,
						{
							backgroundColor: colores.bordeFuerte,
							top: primero ? MEDIO_NODO : 0,
							bottom: ultimo ? undefined : 0,
							height: ultimo ? MEDIO_NODO : undefined,
						},
						primero && ultimo && estilos.sinLinea,
					]}
				/>
				<View style={[estilos.nodo, { backgroundColor: color.suave, borderColor: colores.fondo }]}>
					<Ionicons name={tipo.icono} size={18} color={color.color} />
				</View>
			</View>

			{/* tarjeta */}
			<View style={estilos.columnaTarjeta}>
				<Tarjeta
					onPress={onPress}
					acento={color.color}
					accessibilityLabel={`${tipo.nombre}, ${hora}, ${evento.titulo}${
						evento.clienteNombre === null ? '' : `, con ${evento.clienteNombre}`
					}`}
					style={estilos.tarjeta}
				>
					<View style={estilos.cuerpo}>
						<View style={[estilos.pildora, { backgroundColor: color.suave }]}>
							<Texto numberOfLines={1} style={[estilos.textoPildora, { color: color.color }]}>
								{tipo.nombre}
							</Texto>
						</View>
						<Texto variante="fuerte" numberOfLines={2}>
							{evento.titulo}
						</Texto>
						{evento.clienteNombre === null ? null : (
							<View style={estilos.cliente}>
								<Ionicons name="person-circle-outline" size={20} color={colores.textoSuave} />
								<Texto variante="suave" numberOfLines={1} style={estilos.nombreCliente}>
									{evento.clienteNombre}
								</Texto>
							</View>
						)}
					</View>
					{onPress === undefined ? null : (
						<Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
					)}
				</Tarjeta>
			</View>
		</View>
	)
}

const NODO = 34
// the node sits level with the first line of the time
const ARRIBA_NODO = ESPACIO.m - 2
const MEDIO_NODO = ARRIBA_NODO + NODO / 2

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'stretch' },
	columnaHora: { width: ANCHO_HORA, paddingTop: ESPACIO.m - 1, alignItems: 'flex-start' },
	hora: { fontSize: TAMANO.grande, lineHeight: 26, fontWeight: '700', letterSpacing: -0.4 },
	horaFin: { fontVariant: ['tabular-nums'] },
	todoElDia: { fontWeight: '600', lineHeight: 19 },
	carril: { width: ANCHO_CARRIL, alignItems: 'center' },
	linea: { position: 'absolute', width: 2, borderRadius: 1 },
	sinLinea: { width: 0 },
	nodo: {
		marginTop: ARRIBA_NODO - 3,
		width: NODO + 6,
		height: NODO + 6,
		borderRadius: RADIO.total,
		borderWidth: 3,
		alignItems: 'center',
		justifyContent: 'center',
	},
	columnaTarjeta: { flex: 1, paddingBottom: ESPACIO.m - 4 },
	tarjeta: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s, minHeight: 56 },
	cuerpo: { flex: 1, gap: ESPACIO.xs + 2 },
	pildora: {
		alignSelf: 'flex-start',
		paddingHorizontal: ESPACIO.s + 2,
		paddingVertical: 2,
		borderRadius: RADIO.total,
	},
	textoPildora: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
	cliente: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs + 2 },
	nombreCliente: { flexShrink: 1, fontSize: TAMANO.pequeno + 1, lineHeight: 22 },
})
