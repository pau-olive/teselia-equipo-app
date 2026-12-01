import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { getInvestigacion } from '@/api/investigacion'
import { Hueso } from '@/investigacion/esqueleto'
import { estadoVisible } from '@/investigacion/estado'
import { estaRelleno } from '@/investigacion/formato'
import { Boton, ESPACIO, Etiqueta, RADIO, Seccion, Tarjeta, Texto, useColores } from '@/ui'

import type { InvestigacionDetalle } from '@/api/investigacion'

type Props = { activoId: string }

const MINIATURAS = 4

// resumen de la investigación para la ficha del activo, con «Abrir investigación»
export const SeccionInvestigacion = ({ activoId }: Props) => {
	const router = useRouter()
	const colores = useColores()
	const [detalle, setDetalle] = useState<InvestigacionDetalle | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [sinInvestigacion, setSinInvestigacion] = useState(false)
	const turno = useRef(0)

	const cargar = useCallback(async () => {
		const miTurno = ++turno.current
		try {
			const d = await getInvestigacion(activoId)
			if (miTurno !== turno.current) return
			setDetalle(d)
			setSinInvestigacion(false)
			setError(null)
		} catch (e) {
			if (miTurno !== turno.current) return
			if (e instanceof ApiError && e.status === 404) {
				setSinInvestigacion(true)
				setError(null)
			} else {
				setError(e instanceof ApiError ? e.message : 'No se ha podido cargar.')
			}
		}
	}, [activoId])

	// al volver del formulario se ve lo último apuntado
	useFocusEffect(
		useCallback(() => {
			void cargar()
		}, [cargar]),
	)

	const abrir = () =>
		router.push({ pathname: '/mas/investigacion/[activoId]', params: { activoId } })

	let cuerpo
	if (detalle === null && !sinInvestigacion && error === null) {
		cuerpo = (
			<>
				<Hueso ancho={120} alto={26} radio={RADIO.total} />
				<Hueso ancho="70%" />
				<Hueso alto={56} />
			</>
		)
	} else if (error !== null && detalle === null) {
		cuerpo = (
			<>
				<Texto variante="suave">{error}</Texto>
				<Boton texto="Reintentar" icono="refresh" variante="secundario" onPress={() => void cargar()} />
			</>
		)
	} else if (detalle === null) {
		cuerpo = (
			<>
				<View style={estilos.linea}>
					<Ionicons name="search-outline" size={22} color={colores.textoSuave} />
					<Texto variante="suave" style={estilos.flex}>
						Este activo aún no tiene investigación.
					</Texto>
				</View>
				<Boton texto="Empezar investigación" icono="search" iconoFinal="arrow-forward" onPress={abrir} />
			</>
		)
	} else {
		const estado = estadoVisible(detalle.hecha, detalle.agenda.programadaPara)
		const rellenos = detalle.campos.filter(c => estaRelleno(c.valor)).length
		const destacados = detalle.campos.filter(
			c => (c.tipo === 'opcion' || c.tipo === 'sino') && estaRelleno(c.valor),
		)
		const fotos = detalle.fotos.slice(0, MINIATURAS)
		const resto = detalle.fotos.length - fotos.length
		cuerpo = (
			<>
				<View style={estilos.etiquetas}>
					<Etiqueta texto={estado.texto} tono={estado.tono} punto={estado.tono === 'aviso'} />
					{destacados.slice(0, 3).map(c => (
						<Etiqueta
							key={c.clave}
							texto={
								c.tipo === 'sino'
									? `${c.etiqueta}: ${c.valor === true ? 'sí' : 'no'}`
									: (c.opciones?.find(o => o.valor === c.valor)?.etiqueta ?? String(c.valor))
							}
						/>
					))}
				</View>
				<View style={estilos.datos}>
					<View style={estilos.dato}>
						<Texto variante="dato">
							{rellenos}/{detalle.campos.length}
						</Texto>
						<Texto variante="pequeno">datos apuntados</Texto>
					</View>
					<View style={estilos.dato}>
						<Texto variante="dato">{detalle.fotos.length}</Texto>
						<Texto variante="pequeno">{detalle.fotos.length === 1 ? 'foto' : 'fotos'}</Texto>
					</View>
				</View>
				{fotos.length === 0 ? null : (
					<View style={estilos.miniaturas}>
						{fotos.map((f, i) => (
							<View key={f.id} style={estilos.miniatura}>
								<Image
									source={{ uri: f.url }}
									style={[estilos.imagen, { backgroundColor: colores.superficieSuave }]}
									contentFit="cover"
									transition={150}
								/>
								{i === fotos.length - 1 && resto > 0 ? (
									<View style={[estilos.mas, { backgroundColor: colores.primarioSuave }]}>
										<Texto variante="fuerte" style={{ color: colores.primario }}>
											+{resto}
										</Texto>
									</View>
								) : null}
							</View>
						))}
					</View>
				)}
				<Boton
					texto="Abrir investigación"
					icono="search"
					iconoFinal="arrow-forward"
					variante={detalle.hecha ? 'secundario' : 'primario'}
					onPress={abrir}
				/>
			</>
		)
	}

	return (
		<Seccion titulo="Investigación">
			<Tarjeta>{cuerpo}</Tarjeta>
		</Seccion>
	)
}

const estilos = StyleSheet.create({
	linea: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	flex: { flex: 1 },
	etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	datos: { flexDirection: 'row', gap: ESPACIO.l, paddingVertical: ESPACIO.xs },
	dato: { gap: 0 },
	miniaturas: { flexDirection: 'row', gap: ESPACIO.s },
	miniatura: { width: 72, height: 72 },
	imagen: { width: '100%', height: '100%', borderRadius: RADIO.s },
	mas: {
		position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
		borderRadius: RADIO.s,
		alignItems: 'center',
		justifyContent: 'center',
		opacity: 0.92,
	},
})
