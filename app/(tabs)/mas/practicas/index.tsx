import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { getEquipoPracticas, getPracticas } from '@/api/practicas'
import { textoHorario } from '@/practicas/formato'
import { ListaSemana } from '@/practicas/lista-semana'
import { SeccionEquipo } from '@/practicas/seccion-equipo'
import { TarjetaHoy } from '@/practicas/tarjeta-hoy'
import { TarjetaProgreso } from '@/practicas/tarjeta-progreso'
import {
	Boton,
	ESPACIO,
	EstadoError,
	EstadoVacio,
	Etiqueta,
	Pantalla,
	RADIO,
	Tarjeta,
	Texto,
	useColores,
} from '@/ui'
import { Esqueleto } from '@/ui/esqueleto'

import type { DiaPracticas, PracticanteEquipo, Practicas } from '@/api/practicas'

type Datos = { mias: Practicas; equipo: PracticanteEquipo[] | null }

// the web's /app/horario: my practicum progress, today, this week, and the team for whoever validates
export default function PantallaPracticas() {
	const router = useRouter()
	const colores = useColores()
	const [datos, setDatos] = useState<Datos | null>(null)
	const [error, setError] = useState<string | null>(null)
	const turno = useRef(0)
	const hayDatos = useRef(false)

	const cargar = useCallback(async (silencioso: boolean) => {
		const miTurno = ++turno.current
		if (!silencioso) setError(null)
		try {
			// the team part never blocks my own screen: if it fails it is simply hidden
			const [mias, equipo] = await Promise.all([
				getPracticas(),
				getEquipoPracticas().catch(() => null),
			])
			if (miTurno !== turno.current) return
			hayDatos.current = true
			setDatos({ mias, equipo })
			setError(null)
		} catch (e) {
			if (miTurno === turno.current && !silencioso) {
				setError(e instanceof ApiError ? e.message : 'No se ha podido cargar. Revisa la conexión.')
			}
		}
	}, [])

	// reload every time the screen comes back into view (after writing hours or an absence)
	useFocusEffect(
		useCallback(() => {
			void cargar(hayDatos.current)
		}, [cargar]),
	)

	const apuntar = (fecha: string, horas: number) =>
		router.push({ pathname: '/mas/practicas/apuntar', params: { fecha, horas: String(horas) } })

	if (datos === null) {
		return error === null ? (
			<Pantalla titulo="Prácticas">
				<EsqueletoPracticas />
			</Pantalla>
		) : (
			<Pantalla titulo="Prácticas" scroll={false}>
				<EstadoError mensaje={error} onReintentar={() => void cargar(false)} />
			</Pantalla>
		)
	}

	const { mias, equipo } = datos
	const hayEquipo = equipo !== null

	if (!mias.esPracticante && !hayEquipo) {
		return (
			<Pantalla titulo="Prácticas" scroll={false}>
				<EstadoVacio
					icono="school-outline"
					titulo="No tienes horario de prácticas"
					texto="Si crees que es un error, pídeselo a tu responsable."
				/>
			</Pantalla>
		)
	}

	const horario = mias.horario === null ? null : textoHorario(mias.horario)
	const sugeridas = (d: { previstas: number; apuntadas: number }) =>
		d.apuntadas > 0 ? d.apuntadas : d.previstas

	return (
		<Pantalla titulo="Prácticas">
			{mias.esPracticante ? (
				<>
					{mias.progreso === null ? null : <TarjetaProgreso progreso={mias.progreso} />}
					{mias.hoy === null ? (
						<Tarjeta relleno="amplio">
							<View style={estilos.filaIcono}>
								<View style={[estilos.medallon, { backgroundColor: colores.superficieSuave }]}>
									<Ionicons name="cafe-outline" size={24} color={colores.textoSuave} />
								</View>
								<View style={estilos.flex}>
									<Texto variante="titulo" accessibilityRole="header">
										Hoy
									</Texto>
									<Texto variante="suave">No tienes horas previstas.</Texto>
								</View>
								<Etiqueta texto="Libre" />
							</View>
						</Tarjeta>
					) : (
						<TarjetaHoy
							hoy={mias.hoy}
							onApuntar={() => {
								const hoy = mias.hoy
								if (hoy === null) return
								apuntar(
									hoy.fecha,
									sugeridas({ previstas: hoy.previstas, apuntadas: hoy.apuntadas }),
								)
							}}
						/>
					)}
					{mias.semana.length === 0 ? null : (
						<ListaSemana
							semana={mias.semana}
							onApuntar={(dia: DiaPracticas) => apuntar(dia.fecha, sugeridas(dia))}
						/>
					)}
					<Boton
						texto="Avisar de una ausencia"
						icono="alert-circle-outline"
						variante="secundario"
						onPress={() => router.push('/mas/practicas/ausencia')}
					/>
					{horario === null ? null : (
						<Tarjeta variante="plana">
							<View style={estilos.filaIcono}>
								<View style={[estilos.medallon, { backgroundColor: colores.primarioSuave }]}>
									<Ionicons name="time-outline" size={24} color={colores.primario} />
								</View>
								<View style={estilos.flex}>
									<Texto variante="pequeno">Tu horario</Texto>
									<Texto variante="fuerte">{horario}</Texto>
								</View>
							</View>
						</Tarjeta>
					)}
				</>
			) : null}
			{hayEquipo ? (
				<View style={mias.esPracticante ? estilos.separado : undefined}>
					<SeccionEquipo equipo={equipo} onCambio={() => void cargar(true)} />
				</View>
			) : null}
		</Pantalla>
	)
}

// same shape as the screen while it loads: progress, today and the week
const EsqueletoPracticas = () => (
	<View style={estilos.esqueleto} accessibilityRole="progressbar" accessibilityLabel="Cargando tus prácticas">
		<Tarjeta relleno="amplio">
			<View style={estilos.filaIcono}>
				<Esqueleto ancho={44} alto={44} radio="total" />
				<Esqueleto ancho={140} alto={22} />
			</View>
			<Esqueleto ancho={160} alto={64} radio="m" />
			<Esqueleto alto={22} radio="total" />
			<Esqueleto ancho="70%" alto={18} />
		</Tarjeta>
		<Tarjeta relleno="amplio">
			<Esqueleto ancho={90} alto={28} />
			<View style={estilos.filaIcono}>
				<Esqueleto alto={84} radio="m" style={estilos.mitad} />
				<Esqueleto alto={84} radio="m" style={estilos.mitad} />
			</View>
			<Esqueleto alto={56} radio="s" />
		</Tarjeta>
		<Tarjeta>
			{[0, 1, 2, 3].map(i => (
				<View key={i} style={estilos.filaIcono}>
					<Esqueleto ancho={44} alto={44} radio="total" />
					<View style={[estilos.flex, estilos.lineas]}>
						<Esqueleto ancho="50%" alto={18} />
						<Esqueleto ancho="35%" alto={14} />
					</View>
				</View>
			))}
		</Tarjeta>
	</View>
)

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	separado: { marginTop: ESPACIO.l },
	filaIcono: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s + 4 },
	medallon: {
		width: 48,
		height: 48,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	esqueleto: { gap: ESPACIO.m },
	mitad: { flex: 1, width: 'auto' },
	lineas: { gap: ESPACIO.s },
})
