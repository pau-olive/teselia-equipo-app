import Ionicons from '@expo/vector-icons/Ionicons'
import { useCallback, useEffect, useState } from 'react'
import {
	ActivityIndicator,
	Alert,
	KeyboardAvoidingView,
	Linking,
	Modal,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { crearTarea } from '@/api'
import { getOpcionesResultado } from '@/api/llamadas'
import { router } from 'expo-router'
import type { Href } from 'expo-router'

import { seGrabaSola } from '@/grabaciones/grabacion-automatica'
import { cargaPendiente, descartarPendiente, guardarResultado, useLlamadas } from '@/llamadas/llamar'
import { FormularioTarea } from '@/tareas/formulario-tarea'
import { marcarCambios } from '@/tareas/memoria'
import { Aviso, Boton, Campo, ESPACIO, Etiqueta, RADIO, Texto, useColores } from '@/ui'

import type {
	EnlaceHorarios,
	OpcionesResultado,
	PreguntaGuion,
	RespuestasGuion,
	ResultadoLlamada,
} from '@/api/llamadas'
import type { LlamadaTerminada } from '@/llamadas/llamar'

// la hoja que sale al colgar es la ventana «Registrar llamada» de la ficha web: los mismos
// resultados («No contestó» manda el WhatsApp para que elija hora, «Contestó»), el guion de la
// primera llamada, la nota y «Asignar tarea». los textos y el orden vienen del servidor
// (GET /api/movil/llamadas), así que la app no puede inventarse opciones

// se piden una vez por sesión de la app
let opcionesEnMemoria: OpcionesResultado | null = null

const textoDuracion = (segundos: number | null): string | null => {
	if (segundos === null) return null
	if (segundos < 60) return `${segundos} s`
	const minutos = Math.floor(segundos / 60)
	const resto = segundos % 60
	return resto === 0 ? `${minutos} min` : `${minutos} min ${resto} s`
}

// el aviso que la web enseña como toast tras «No contestó»
const avisarEnlace = (enlace: EnlaceHorarios) => {
	const url = enlace.whatsappUrl
	Alert.alert(
		enlace.enviado ? 'Enlace enviado' : 'Enlace no enviado',
		enlace.aviso,
		url === null
			? [{ text: 'Vale' }]
			: [
					{ text: 'Cerrar', style: 'cancel' },
					{ text: 'Abrir WhatsApp', onPress: () => void Linking.openURL(url).catch(() => undefined) },
				],
	)
}

// hoja que sale al colgar. se monta una vez en la raíz
export const HojaResultado = () => {
	const { pendiente } = useLlamadas()

	useEffect(() => {
		void cargaPendiente()
	}, [])

	if (pendiente === null) return null
	// la clave hace que cada llamada nueva empiece limpia
	return <Hoja key={`${pendiente.clienteId}-${pendiente.inicio}`} pendiente={pendiente} />
}

const Hoja = ({ pendiente }: { pendiente: LlamadaTerminada }) => {
	const colores = useColores()
	const margen = useSafeAreaInsets()
	const [opciones, setOpciones] = useState<OpcionesResultado | null>(opcionesEnMemoria)
	const [errorCarga, setErrorCarga] = useState<string | null>(null)
	const [nota, setNota] = useState('')
	const [guion, setGuion] = useState<RespuestasGuion>({})
	const [guionAbierto, setGuionAbierto] = useState(false)
	const [guardando, setGuardando] = useState<ResultadoLlamada | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [tareaAbierta, setTareaAbierta] = useState(false)
	const [tareaCreada, setTareaCreada] = useState(false)
	// llamada larga (≥ 40 s): se guarda sola como «Contestó» en unos segundos, salvo que el gestor elija
	const [autoContesto, setAutoContesto] = useState(pendiente.resultadoSugerido === 'contesto')

	const cargar = useCallback(() => {
		setErrorCarga(null)
		getOpcionesResultado()
			.then(o => {
				opcionesEnMemoria = o
				setOpciones(o)
			})
			.catch((e: unknown) =>
				setErrorCarga(e instanceof Error ? e.message : 'No se han podido cargar las opciones.'),
			)
	}, [])

	useEffect(() => {
		if (opciones === null) cargar()
	}, [opciones, cargar])

	const guardar = async (resultado: ResultadoLlamada) => {
		setGuardando(resultado)
		setError(null)
		try {
			const guardada = await guardarResultado(resultado, nota, guion)
			if (guardada?.enlace) avisarEnlace(guardada.enlace)
			// si la llamada se ha grabado (grabación automática o marcador de Samsung), se abre su
			// revisión: espera a que suba el audio y a la transcripción, y enseña lo que propone la IA
			if (guardada && resultado === 'contesto' && seGrabaSola())
				router.push(`/mas/revisiones/${guardada.id}` as Href)
		} catch (e) {
			setError(e instanceof Error ? e.message : 'No se ha podido guardar la llamada.')
		} finally {
			setGuardando(null)
		}
	}

	useEffect(() => {
		if (!autoContesto || opciones === null || guardando !== null) return
		if (!opciones.resultados.some(r => r.valor === 'contesto')) return
		const t = setTimeout(() => {
			setAutoContesto(false)
			void guardar('contesto')
		}, 3000)
		return () => clearTimeout(t)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [autoContesto, opciones, guardando])

	const cancelar = () => {
		Alert.alert('¿No apuntar esta llamada?', 'No quedará en la ficha del cliente.', [
			{ text: 'Volver', style: 'cancel' },
			{ text: 'No apuntar', style: 'destructive', onPress: descartarPendiente },
		])
	}

	const duracion = textoDuracion(pendiente.duracionSeg)
	const ocupado = guardando !== null

	return (
		<Modal visible transparent animationType="slide" onRequestClose={() => undefined}>
			<KeyboardAvoidingView style={estilos.fondo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
				<View
					style={[estilos.hoja, { backgroundColor: colores.fondo, paddingBottom: margen.bottom + ESPACIO.l }]}
				>
					<ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
						<View style={[estilos.asa, { backgroundColor: colores.bordeFuerte }]} />
						<View style={estilos.cabecera}>
							<View style={[estilos.icono, { backgroundColor: colores.primarioSuave }]}>
								<Ionicons name="call" size={26} color={colores.primario} />
							</View>
							<View style={estilos.titulos}>
								<Texto variante="titulo">{opciones?.titulo ?? 'Registrar llamada'}</Texto>
								<Texto variante="suave" numberOfLines={2}>
									{pendiente.nombre}
								</Texto>
							</View>
						</View>
						<View style={estilos.etiquetas}>
							{duracion === null ? null : <Etiqueta texto={`Duración ${duracion}`} tono="neutro" />}
							{pendiente.resultadoSugerido === 'no_contesto' ? (
								<Etiqueta texto="No llegó a conectar" tono="aviso" />
							) : null}
							{pendiente.resultadoSugerido === 'contesto' ? (
								<Etiqueta texto="Más de 40 s: lo ha cogido" tono="exito" />
							) : null}
						</View>

						{opciones === null ? (
							errorCarga === null ? (
								<View style={estilos.cargando}>
									<ActivityIndicator color={colores.primario} />
								</View>
							) : (
								<>
									<Aviso tono="error" titulo="No se han cargado las opciones">
										{errorCarga}
									</Aviso>
									<Boton texto="Reintentar" icono="refresh" variante="secundario" onPress={cargar} />
								</>
							)
						) : (
							<>
								<Boton
									texto={tareaCreada ? 'Tarea asignada' : opciones.asignarTarea}
									icono={tareaCreada ? 'checkmark' : 'clipboard-outline'}
									variante="secundario"
									tamano="compacto"
									onPress={() => setTareaAbierta(true)}
									desactivado={ocupado}
								/>

								<Guion
									titulo={opciones.guion.titulo}
									intro={opciones.guion.intro}
									preguntas={opciones.guion.preguntas}
									abierto={guionAbierto}
									onAbrir={() => setGuionAbierto(!guionAbierto)}
									respuestas={guion}
									onCambiar={setGuion}
								/>

								<Campo
									etiqueta={opciones.nota.etiqueta}
									icono="create-outline"
									value={nota}
									onChangeText={setNota}
									multiline
									placeholder={opciones.nota.placeholder}
								/>

								<Texto variante="suave">{opciones.ayuda}</Texto>
								{autoContesto ? (
									<Aviso tono="exito" titulo="Se guarda como «Contestó»">
										La llamada ha durado más de 40 s, así que se apunta sola en 3 segundos. Si no lo cogió,
										elige otra opción.
									</Aviso>
								) : null}

								{error === null ? null : (
									<Aviso tono="error" titulo="No se ha guardado">
										{error}
									</Aviso>
								)}

								{opciones.resultados.map(r => (
									<BotonResultado
										key={r.valor}
										texto={r.etiqueta}
										tono={r.valor === 'contesto' ? 'exito' : 'peligro'}
										cargando={guardando === r.valor}
										desactivado={ocupado}
										onPress={() => {
											setAutoContesto(false)
											void guardar(r.valor)
										}}
									/>
								))}
							</>
						)}

						<Boton
							texto={opciones?.cancelar ?? 'Cancelar'}
							variante="fantasma"
							onPress={cancelar}
							desactivado={ocupado}
						/>
					</ScrollView>
				</View>
			</KeyboardAvoidingView>

			<Modal
				visible={tareaAbierta}
				animationType="slide"
				presentationStyle="pageSheet"
				onRequestClose={() => setTareaAbierta(false)}
			>
				<View style={[estilos.tarea, { backgroundColor: colores.fondo, paddingTop: margen.top }]}>
					<View style={estilos.tareaCabecera}>
						<Texto variante="titulo">{opciones?.asignarTarea ?? 'Asignar tarea'}</Texto>
						<Pressable
							onPress={() => setTareaAbierta(false)}
							accessibilityRole="button"
							accessibilityLabel="Cerrar"
							hitSlop={12}
						>
							<Ionicons name="close" size={28} color={colores.texto} />
						</Pressable>
					</View>
					<ScrollView
						contentContainerStyle={[estilos.tareaContenido, { paddingBottom: margen.bottom + ESPACIO.l }]}
						keyboardShouldPersistTaps="handled"
					>
						<FormularioTarea
							inicial={{
								id: '',
								titulo: '',
								descripcion: null,
								vence: null,
								hecha: false,
								clienteId: pendiente.clienteId,
								clienteNombre: pendiente.nombre,
							}}
							textoGuardar="Crear tarea"
							onGuardar={async datos => {
								await crearTarea({
									titulo: datos.titulo,
									descripcion: datos.descripcion === '' ? undefined : datos.descripcion,
									vence: datos.vence ?? undefined,
									clienteId: pendiente.clienteId,
								})
								marcarCambios()
								setTareaCreada(true)
								setTareaAbierta(false)
							}}
						/>
					</ScrollView>
				</View>
			</Modal>
		</Modal>
	)
}

type PropsBotonResultado = {
	texto: string
	tono: 'exito' | 'peligro'
	cargando: boolean
	desactivado: boolean
	onPress: () => void
}

// «No contestó» en rojo con borde y «Contestó» en verde lleno, como los botones de la web
const BotonResultado = ({ texto, tono, cargando, desactivado, onPress }: PropsBotonResultado) => {
	const colores = useColores()
	const lleno = tono === 'exito'
	const fuerte = lleno ? colores.exito : colores.peligro
	const fondo = lleno ? colores.exito : colores.peligroSuave
	const color = lleno ? colores.tarjeta : colores.peligro
	return (
		<Pressable
			onPress={onPress}
			disabled={desactivado}
			accessibilityRole="button"
			accessibilityLabel={texto}
			accessibilityState={{ disabled: desactivado, busy: cargando }}
			style={({ pressed }) => [
				estilos.resultado,
				{ backgroundColor: fondo, borderColor: fuerte },
				pressed && estilos.pulsado,
				desactivado && !cargando && estilos.inactivo,
			]}
		>
			{cargando ? <ActivityIndicator color={color} /> : null}
			<Texto variante="fuerte" style={{ color }}>
				{texto}
			</Texto>
		</Pressable>
	)
}

type PropsGuion = {
	titulo: string
	intro: string
	preguntas: PreguntaGuion[]
	abierto: boolean
	onAbrir: () => void
	respuestas: RespuestasGuion
	onCambiar: (respuestas: RespuestasGuion) => void
}

// el guion de la primera llamada de la web, plegado para no tapar los botones
const Guion = ({ titulo, intro, preguntas, abierto, onAbrir, respuestas, onCambiar }: PropsGuion) => {
	const colores = useColores()
	const marcadas = Object.values(respuestas).filter(v => v !== '').length
	return (
		<View style={[estilos.guion, { backgroundColor: colores.tarjeta, borderColor: colores.borde }]}>
			<Pressable
				onPress={onAbrir}
				accessibilityRole="button"
				accessibilityState={{ expanded: abierto }}
				style={estilos.guionCabecera}
			>
				<View style={estilos.titulos}>
					<Texto variante="fuerte">{titulo}</Texto>
					{marcadas > 0 ? <Texto variante="pequeno">{marcadas} marcadas</Texto> : null}
				</View>
				<Ionicons name={abierto ? 'chevron-up' : 'chevron-down'} size={22} color={colores.textoSuave} />
			</Pressable>
			{abierto ? (
				<View style={estilos.guionCuerpo}>
					<Texto>«{intro}»</Texto>
					{preguntas.map((p, i) => (
						<View key={p.clave} style={estilos.pregunta}>
							<Texto variante="fuerte">
								{i + 1}. {p.pregunta}
							</Texto>
							{p.ayuda === null ? null : (
								<Texto variante="pequeno">
									{p.paso === null ? '' : `${p.paso}. `}
									{p.ayuda}
								</Texto>
							)}
							<View style={estilos.pildoras}>
								{p.opciones.map(o => {
									const elegida = respuestas[p.clave] === o.valor
									return (
										<Pressable
											key={o.valor}
											onPress={() => onCambiar({ ...respuestas, [p.clave]: elegida ? '' : o.valor })}
											accessibilityRole="radio"
											accessibilityState={{ checked: elegida }}
											style={[
												estilos.pildora,
												{
													backgroundColor: elegida ? colores.primario : colores.superficieSuave,
													borderColor: elegida ? colores.primario : colores.borde,
												},
											]}
										>
											<Texto
												variante="pequeno"
												style={{ color: elegida ? colores.sobrePrimario : colores.texto }}
											>
												{o.etiqueta}
											</Texto>
										</Pressable>
									)
								})}
							</View>
						</View>
					))}
				</View>
			) : null}
		</View>
	)
}

const estilos = StyleSheet.create({
	// velo oscuro detrás de la hoja
	fondo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
	hoja: {
		borderTopLeftRadius: RADIO.l,
		borderTopRightRadius: RADIO.l,
		maxHeight: '92%',
	},
	contenido: { paddingHorizontal: ESPACIO.l, paddingTop: ESPACIO.s + 4, gap: ESPACIO.m },
	asa: { width: 44, height: 5, borderRadius: RADIO.total, alignSelf: 'center', marginBottom: ESPACIO.xs },
	cabecera: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	icono: {
		width: 52,
		height: 52,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	titulos: { flex: 1, gap: 2 },
	etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	cargando: { paddingVertical: ESPACIO.l },
	resultado: {
		minHeight: 56,
		borderWidth: 2,
		borderRadius: RADIO.m,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ESPACIO.s,
		paddingHorizontal: ESPACIO.m,
	},
	pulsado: { transform: [{ scale: 0.98 }] },
	inactivo: { opacity: 0.5 },
	guion: { borderWidth: 1, borderRadius: RADIO.m },
	guionCabecera: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s,
		padding: ESPACIO.m,
		minHeight: 56,
	},
	guionCuerpo: { paddingHorizontal: ESPACIO.m, paddingBottom: ESPACIO.m, gap: ESPACIO.m },
	pregunta: { gap: ESPACIO.xs },
	pildoras: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	pildora: {
		borderWidth: 1,
		borderRadius: RADIO.total,
		paddingHorizontal: ESPACIO.m,
		paddingVertical: ESPACIO.s,
		minHeight: 40,
		justifyContent: 'center',
	},
	tarea: { flex: 1 },
	tareaCabecera: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: ESPACIO.l,
		paddingVertical: ESPACIO.m,
	},
	tareaContenido: { paddingHorizontal: ESPACIO.l, gap: ESPACIO.m },
})
