import Ionicons from '@expo/vector-icons/Ionicons'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { getInvestigacion, terminarInvestigacion } from '@/api/investigacion'
import { ControlCampo } from '@/investigacion/control-campo'
import { EsqueletoFormulario } from '@/investigacion/esqueleto'
import { estadoVisible } from '@/investigacion/estado'
import { abrirComoLlegar, direccionCompleta, estaRelleno, textoFecha } from '@/investigacion/formato'
import { FotosInvestigacion } from '@/investigacion/fotos'
import { IndicadorGuardado } from '@/investigacion/indicador-guardado'
import { avisarCambioInvestigacion } from '@/investigacion/memoria'
import { useGuardadoAutomatico } from '@/investigacion/use-guardado-automatico'
import {
	Aviso,
	Boton,
	ESPACIO,
	EstadoError,
	Etiqueta,
	Pantalla,
	RADIO,
	Seccion,
	Tarjeta,
	Texto,
	useColores,
} from '@/ui'

import type { CampoInvestigacion, FotoInvestigacion, InvestigacionDetalle, ValorCampo } from '@/api/investigacion'

type Grupo = { titulo: string; campos: CampoInvestigacion[] }

// respeta el orden en que el servidor manda los campos
const agrupar = (campos: CampoInvestigacion[]): Grupo[] => {
	const grupos: Grupo[] = []
	for (const c of campos) {
		const titulo = c.grupo.trim() === '' ? 'Datos' : c.grupo
		const g = grupos.find(x => x.titulo === titulo)
		if (g === undefined) grupos.push({ titulo, campos: [c] })
		else g.campos.push(c)
	}
	return grupos
}

// formulario de la visita: pensado para rellenar de pie en la puerta, con botones grandes y
// guardado automático (no hay botón «Guardar»)
export default function FormularioInvestigacion() {
	const router = useRouter()
	const colores = useColores()
	const { activoId, titulo: tituloRuta } = useLocalSearchParams<{ activoId: string; titulo?: string }>()
	const [detalle, setDetalle] = useState<InvestigacionDetalle | null>(null)
	const [valores, setValores] = useState<Record<string, ValorCampo>>({})
	const [fotos, setFotos] = useState<FotoInvestigacion[]>([])
	const [hecha, setHecha] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [terminando, setTerminando] = useState(false)
	const guardado = useGuardadoAutomatico(activoId)
	const turno = useRef(0)

	const cargar = useCallback(async () => {
		const miTurno = ++turno.current
		setError(null)
		try {
			const d = await getInvestigacion(activoId)
			if (miTurno !== turno.current) return
			setDetalle(d)
			setValores(Object.fromEntries(d.campos.map(c => [c.clave, c.valor])))
			setFotos(d.fotos)
			setHecha(d.hecha)
		} catch (e) {
			if (miTurno === turno.current) {
				setError(e instanceof ApiError ? e.message : 'No se ha podido cargar. Revisa la conexión.')
			}
		}
	}, [activoId])

	useEffect(() => {
		void cargar()
	}, [cargar])

	// tras subir una foto: si el servidor no la devolvió, se vuelve a pedir la lista (solo las fotos,
	// para no pisar lo que se está escribiendo)
	const fotoSubida = (foto: FotoInvestigacion | null) => {
		if (foto !== null) {
			setFotos(f => [...f, foto])
			return
		}
		getInvestigacion(activoId)
			.then(d => setFotos(d.fotos))
			.catch(() => undefined)
	}

	const cambiar = (clave: string, valor: ValorCampo, retardo: number) => {
		setValores(v => ({ ...v, [clave]: valor }))
		guardado.cambiar(clave, valor, retardo)
	}

	const terminar = async () => {
		setTerminando(true)
		try {
			const todoGuardado = await guardado.vaciar()
			if (!todoGuardado) {
				Alert.alert('Falta guardar', 'Hay cambios sin guardar. Revisa la conexión y vuelve a intentarlo.')
				return
			}
			await terminarInvestigacion(activoId)
			setHecha(true)
			avisarCambioInvestigacion()
			Alert.alert('Investigación terminada', 'Ya está en «Hechas». ¡Buen trabajo!', [
				{ text: 'Volver a la lista', onPress: () => router.back() },
				{ text: 'Quedarme aquí', style: 'cancel' },
			])
		} catch (e) {
			Alert.alert(
				'No se ha podido terminar',
				e instanceof ApiError ? e.message : 'Revisa la conexión e inténtalo de nuevo.',
			)
		} finally {
			setTerminando(false)
		}
	}

	const confirmarTerminar = () =>
		Alert.alert(
			'¿Terminar la investigación?',
			'Se guardará todo y pasará a «Hechas». Podrás seguir corrigiéndola después.',
			[
				{ text: 'Cancelar', style: 'cancel' },
				{ text: 'Terminar', onPress: () => void terminar() },
			],
		)

	const cabeceraDerecha = <Stack.Screen options={{ headerRight: () => <IndicadorGuardado estado={guardado.estado} /> }} />

	if (detalle === null) {
		return (
			<Pantalla titulo="Investigación" scroll={error === null}>
				{error === null ? <EsqueletoFormulario /> : <EstadoError mensaje={error} onReintentar={() => void cargar()} />}
			</Pantalla>
		)
	}

	const titulo = detalle.titulo ?? tituloRuta ?? 'Investigación del activo'
	const direccion = direccionCompleta({ direccion: detalle.direccion ?? null, ciudad: detalle.ciudad ?? null })
	const programada = detalle.agenda.programadaPara
	const estado = estadoVisible(hecha, programada)
	const grupos = agrupar(detalle.campos)
	const rellenos = detalle.campos.filter(c => estaRelleno(valores[c.clave] ?? null)).length
	const totalCampos = detalle.campos.length
	const fraccion = totalCampos === 0 ? 0 : rellenos / totalCampos

	const comoLlegar = () => {
		if (direccion === null) return
		abrirComoLlegar(direccion).catch(() =>
			Alert.alert('No se ha podido abrir el mapa', 'Comprueba que tienes una app de mapas instalada.'),
		)
	}

	return (
		<Pantalla titulo="Investigación">
			{cabeceraDerecha}
			<Tarjeta relleno="amplio">
				<View style={estilos.etiquetas}>
					<Etiqueta texto={estado.texto} tono={estado.tono} punto={estado.tono === 'aviso'} />
				</View>
				<Texto variante="titulo">{titulo}</Texto>
				{direccion === null ? null : (
					<View style={estilos.linea}>
						<Ionicons name="location-outline" size={22} color={colores.textoSuave} style={estilos.icono} />
						<Texto variante="suave" style={estilos.flex}>
							{direccion}
						</Texto>
					</View>
				)}
				{programada === null || hecha ? null : (
					<View style={estilos.linea}>
						<Ionicons name="calendar-outline" size={22} color={colores.textoSuave} style={estilos.icono} />
						<Texto variante="suave" style={estilos.flex}>
							Programada: {textoFecha(programada) ?? '—'}
						</Texto>
					</View>
				)}
				{totalCampos === 0 ? null : (
					<View style={estilos.progreso}>
						<View style={estilos.lineaProgreso}>
							<Texto variante="pequeno">Datos apuntados</Texto>
							<Texto variante="pequeno" style={[estilos.cifra, { color: colores.texto }]}>
								{rellenos} de {totalCampos}
							</Texto>
						</View>
						<View style={[estilos.barra, { backgroundColor: colores.superficieSuave }]}>
							<View
								style={[
									estilos.relleno,
									{
										width: `${Math.round(fraccion * 100)}%`,
										backgroundColor: fraccion >= 1 ? colores.exito : colores.primario,
									},
								]}
							/>
						</View>
					</View>
				)}
				{direccion === null ? null : (
					<Boton texto="Cómo llegar" icono="navigate" variante="secundario" onPress={comoLlegar} />
				)}
			</Tarjeta>

			{hecha ? (
				<Aviso tono="exito" titulo="Investigación terminada">
					Puedes seguir corrigiendo datos: se guardan solos.
				</Aviso>
			) : (
				<Aviso tono="info">Todo se guarda solo mientras escribes. No hace falta pulsar «Guardar».</Aviso>
			)}

			{guardado.estado === 'error' ? (
				<Aviso tono="error" titulo="No se han guardado los últimos cambios">
					<Texto style={{ color: colores.texto }}>{guardado.error ?? 'Revisa la conexión.'}</Texto>
					<Boton texto="Reintentar" icono="refresh" variante="secundario" tamano="compacto" ancho={false} onPress={guardado.reintentar} />
				</Aviso>
			) : null}

			{grupos.map(g => (
				<Seccion key={g.titulo} titulo={g.titulo}>
					<Tarjeta relleno="amplio" style={estilos.grupo}>
						{g.campos.map(c => (
							<ControlCampo
								key={c.clave}
								campo={c}
								valor={valores[c.clave] ?? null}
								onCambiar={(v, retardo) => cambiar(c.clave, v, retardo)}
							/>
						))}
					</Tarjeta>
				</Seccion>
			))}

			<FotosInvestigacion activoId={activoId} fotos={fotos} onSubida={fotoSubida} />

			<View style={estilos.final}>
				{hecha ? (
					<Boton texto="Volver a la lista" icono="arrow-back" variante="secundario" onPress={() => router.back()} />
				) : (
					<Boton
						texto="Terminar investigación"
						icono="checkmark-done"
						onPress={confirmarTerminar}
						cargando={terminando}
						style={estilos.terminar}
					/>
				)}
			</View>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	linea: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.s },
	icono: { marginTop: 2 },
	flex: { flex: 1 },
	progreso: { gap: ESPACIO.xs + 2 },
	lineaProgreso: { flexDirection: 'row', justifyContent: 'space-between' },
	cifra: { fontWeight: '600' },
	barra: { height: 8, borderRadius: RADIO.total, overflow: 'hidden' },
	relleno: { height: '100%', borderRadius: RADIO.total },
	grupo: { gap: ESPACIO.l },
	final: { marginTop: ESPACIO.m },
	terminar: { minHeight: 64 },
})
