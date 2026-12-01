import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { validarDias } from '@/api/practicas'
import { BarraProgreso } from '@/practicas/barra-progreso'
import { etiquetaDia, horasEs, numeroEs } from '@/practicas/formato'
import { Aviso, Boton, ESPACIO, Etiqueta, RADIO, Seccion, Tarjeta, Texto, useColores } from '@/ui'

import type { PracticanteEquipo } from '@/api/practicas'

type Props = {
	equipo: PracticanteEquipo[]
	// reload after validating so the pending list and the progress update
	onCambio: () => void
}

const iniciales = (nombre: string): string =>
	nombre
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map(p => p.charAt(0).toUpperCase())
		.join('') || '?'

// for whoever manages the horarios: every practicante with their days waiting to be validated
export const SeccionEquipo = ({ equipo, onCambio }: Props) => {
	const pendientes = equipo.reduce((s, p) => s + p.pendientes.length, 0)
	return (
		<Seccion titulo="Equipo">
			{equipo.length === 0 ? (
				<Tarjeta variante="plana">
					<Texto variante="suave">No hay practicantes.</Texto>
				</Tarjeta>
			) : (
				<>
					{pendientes === 0 ? null : (
						<Texto variante="suave">
							{pendientes === 1 ? '1 día por validar' : `${pendientes} días por validar`}
						</Texto>
					)}
					{equipo.map(p => (
						<FichaPracticante key={p.userId} practicante={p} onCambio={onCambio} />
					))}
				</>
			)}
		</Seccion>
	)
}

const FichaPracticante = ({
	practicante,
	onCambio,
}: {
	practicante: PracticanteEquipo
	onCambio: () => void
}) => {
	const colores = useColores()
	// «todos» or the fecha being validated right now
	const [validando, setValidando] = useState<string | null>(null)
	const [error, setError] = useState<string | null>(null)
	const { pendientes } = practicante

	const validar = async (fechas: string[], clave: string) => {
		if (validando !== null || fechas.length === 0) return
		setValidando(clave)
		setError(null)
		try {
			await validarDias({ userId: practicante.userId, fechas })
			onCambio()
		} catch (e) {
			setError(e instanceof ApiError ? e.message : 'No se ha podido validar. Inténtalo de nuevo.')
		} finally {
			setValidando(null)
		}
	}

	const porcentaje =
		practicante.porcentaje === null ? null : Math.min(100, Math.max(0, Math.round(practicante.porcentaje)))
	const horas =
		practicante.hechas !== null && practicante.objetivo !== null
			? `${numeroEs(practicante.hechas)} de ${horasEs(practicante.objetivo)}`
			: null

	return (
		<Tarjeta acento={pendientes.length > 0 ? colores.aviso : undefined}>
			<View style={estilos.cabecera}>
				<View style={[estilos.avatar, { backgroundColor: colores.primarioSuave }]}>
					<Texto variante="fuerte" style={{ color: colores.primario }}>
						{iniciales(practicante.nombre)}
					</Texto>
				</View>
				<View style={[estilos.flex, estilos.nombre]}>
					<Texto variante="subtitulo" numberOfLines={1}>
						{practicante.nombre}
					</Texto>
					{horas === null ? null : <Texto variante="pequeno">{horas}</Texto>}
					{pendientes.length === 0 ? (
						<Etiqueta texto="Al día" tono="exito" punto />
					) : (
						<Etiqueta
							texto={pendientes.length === 1 ? '1 pendiente' : `${pendientes.length} pendientes`}
							tono="aviso"
							punto
						/>
					)}
				</View>
			</View>

			{porcentaje === null ? null : (
				<View style={estilos.progreso}>
					<View style={estilos.flex}>
						<BarraProgreso
							alto={10}
							accessibilityLabel={`Progreso de ${practicante.nombre}`}
							tramos={[{ valor: porcentaje, color: colores.primario }]}
						/>
					</View>
					<Texto variante="dato" style={{ color: colores.primario }}>
						{porcentaje} %
					</Texto>
				</View>
			)}

			{pendientes.length === 0 ? null : (
				<View style={[estilos.dias, { borderTopColor: colores.borde }]}>
					{pendientes.map(d => (
						<View key={d.fecha} style={estilos.dia}>
							<View style={estilos.flex}>
								<Texto variante="fuerte">{etiquetaDia(d.fecha)}</Texto>
								{d.horas > 0 ? <Texto variante="pequeno">{horasEs(d.horas)}</Texto> : null}
							</View>
							<Boton
								texto="Validar"
								variante="secundario"
								icono="checkmark"
								tamano="compacto"
								ancho={false}
								cargando={validando === d.fecha}
								desactivado={validando !== null && validando !== d.fecha}
								onPress={() => void validar([d.fecha], d.fecha)}
							/>
						</View>
					))}
					{pendientes.length > 1 ? (
						<Boton
							texto={`Validar los ${pendientes.length} días`}
							icono="checkmark-done"
							cargando={validando === 'todos'}
							desactivado={validando !== null && validando !== 'todos'}
							onPress={() => void validar(pendientes.map(d => d.fecha), 'todos')}
						/>
					) : null}
				</View>
			)}

			{error === null ? null : (
				<View accessibilityLiveRegion="polite">
					<Aviso tono="error">{error}</Aviso>
				</View>
			)}
		</Tarjeta>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	cabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.s + 4 },
	avatar: {
		width: 44,
		height: 44,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	nombre: { gap: 2, alignItems: 'flex-start' },
	progreso: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s + 4 },
	dias: {
		gap: ESPACIO.s + 4,
		paddingTop: ESPACIO.s + 4,
		marginTop: ESPACIO.xs,
		borderTopWidth: StyleSheet.hairlineWidth,
	},
	dia: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
})
