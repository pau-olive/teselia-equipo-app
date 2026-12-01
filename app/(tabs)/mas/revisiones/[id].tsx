import Ionicons from '@expo/vector-icons/Ionicons'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import * as WebBrowser from 'expo-web-browser'
import { Pressable, StyleSheet, Switch, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { aplicarRevision, getRevision } from '@/api/revision'
import {
	Aviso,
	Boton,
	Campo,
	Cargando,
	ESPACIO,
	EstadoError,
	EstadoVacio,
	Pantalla,
	Seccion,
	Tarjeta,
	Texto,
	useColores,
} from '@/ui'

import type {
	AplicarRevision,
	Preferencias,
	PuntuacionLlamada,
	RevisionLlamada,
	TipoEnvio,
} from '@/api/revision'

const SONDEO_MS = 4000

type TareaEditable = {
	incluir: boolean
	titulo: string
	vence: string
	descripcion: string
	hora: string
	cita: string | null
}
type EnvioEditable = {
	incluir: boolean
	tipo: TipoEnvio
	assetId: string
	canal: 'whatsapp' | 'email'
	cita: string | null
}

const ETIQUETA_ENVIO: Record<TipoEnvio, string> = {
	nda: 'Enviar el NDA',
	homologacion: 'Enviar acceso a la plataforma',
	financiacion: 'Enviar formulario de financiación',
	informe: 'Enviar informe del activo',
}

// mismas opciones que la ficha web (backend-web src/lib/utils/investor-preferences.ts)
const OPCIONES: Record<keyof Preferencias, { value: string; label: string }[]> = {
	objetivo: [
		{ value: 'alquilar_renta', label: 'Alquilar y cobrar renta' },
		{ value: 'comprar_revender', label: 'Comprar y revender' },
		{ value: 'uso_propio', label: 'Uso propio' },
		{ value: 'ampliar_cartera', label: 'Ampliar cartera' },
	],
	tiposActivo: [
		{ value: 'vivienda', label: 'Vivienda' },
		{ value: 'local', label: 'Local / nave' },
		{ value: 'suelo', label: 'Suelo' },
		{ value: 'cualquiera', label: 'Me da igual' },
	],
	categorias: [
		{ value: 'REO', label: 'REO' },
		{ value: 'CDR', label: 'CDR' },
		{ value: 'NPL', label: 'NPL' },
	],
	aceptaOcupados: [
		{ value: 'no', label: 'No' },
		{ value: 'segun_caso', label: 'Según el caso' },
		{ value: 'si', label: 'Sí' },
	],
	formaPago: [
		{ value: 'liquido', label: 'Todo líquido' },
		{ value: 'liquido_financiacion', label: 'Líquido + financiación' },
		{ value: 'financiacion', label: 'Financiación' },
	],
	perfilInversor: [
		{ value: 'particular', label: 'Particular' },
		{ value: 'family_office', label: 'Family office' },
		{ value: 'asesor_patrimonial', label: 'Asesor patrimonial' },
		{ value: 'api_inmobiliaria', label: 'API / Inmobiliaria' },
	],
	ocupacion: [
		{ value: 'empresario', label: 'Empresario' },
		{ value: 'directivo', label: 'Directivo' },
		{ value: 'profesional_liberal', label: 'Profesional liberal' },
		{ value: 'inversor_full_time', label: 'Inversor full-time' },
		{ value: 'jubilado', label: 'Jubilado' },
		{ value: 'otro', label: 'Otro' },
	],
	conocimientoNpl: [
		{ value: 'primera_vez', label: 'Primera vez' },
		{ value: 'idea_general', label: 'Idea general' },
		{ value: 'sabe_poco', label: 'Sabe poco' },
		{ value: 'bien_informado', label: 'Bien informado' },
	],
	canalesContacto: [
		{ value: 'whatsapp', label: 'WhatsApp' },
		{ value: 'email', label: 'Email' },
	],
}

const TITULO_PREF: Record<keyof Preferencias, string> = {
	objetivo: 'Objetivo',
	tiposActivo: 'Tipo de activo',
	categorias: 'Categorías',
	aceptaOcupados: '¿Acepta ocupados?',
	formaPago: 'Forma de pago',
	perfilInversor: 'Perfil',
	ocupacion: 'Ocupación',
	conocimientoNpl: 'Conocimiento de NPL',
	canalesContacto: 'Contacto por',
}

const activoParecido = (texto: string | null, activos: { id: string; titulo: string }[]): string => {
	const palabras = (texto ?? '')
		.toLowerCase()
		.split(/\W+/)
		.filter(p => p.length > 2)
	let mejor = activos[0]?.id ?? ''
	let puntos = -1
	for (const a of activos) {
		const n = palabras.filter(p => a.titulo.toLowerCase().includes(p)).length
		if (n > puntos) {
			puntos = n
			mejor = a.id
		}
	}
	return mejor
}

type Borrador = {
	resumen: string
	queBusca: string
	presupuesto: string
	capital: string
	experiencia: string
	zonas: string
	dudas: string
	financiacion: 'si' | 'no' | null
	siguientePaso: string
	tareas: TareaEditable[]
	envios: EnvioEditable[]
	preferencias: Preferencias
}

const borradorDe = (r: RevisionLlamada): Borrador => {
	const p = r.propuesta
	return {
		resumen: (p?.resumen ?? []).join('\n'),
		queBusca: p?.queBusca ?? '',
		presupuesto: p?.presupuesto ? String(p.presupuesto) : '',
		capital: p?.capital ? String(p.capital) : '',
		experiencia: p?.experiencia ?? '',
		zonas: (p?.zonas ?? []).join(', '),
		dudas: p?.dudas ?? '',
		financiacion: p?.financiacion ?? null,
		siguientePaso: p?.siguientePaso ?? '',
		tareas: r.tareas.map(t => ({
			incluir: true,
			titulo: t.titulo,
			vence: t.vence ?? '',
			descripcion: t.descripcion ?? '',
			hora: t.hora ?? '',
			cita: t.cita ?? null,
		})),
		envios: (r.envios ?? []).map(e => ({
			incluir: true,
			tipo: e.tipo,
			assetId: e.tipo === 'informe' ? activoParecido(e.activo, r.activos ?? []) : '',
			canal: 'whatsapp',
			cita: e.cita ?? null,
		})),
		preferencias: r.preferencias ?? {
			objetivo: null,
			tiposActivo: [],
			categorias: [],
			aceptaOcupados: null,
			formaPago: null,
			perfilInversor: null,
			ocupacion: null,
			conocimientoNpl: null,
			canalesContacto: [],
		},
	}
}

const nulo = (s: string): string | null => (s.trim() === '' ? null : s.trim())
const euros = (s: string): number | null => {
	const n = Number(s.replace(/[^\d]/g, ''))
	return Number.isFinite(n) && n > 0 ? n : null
}
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/

const cuerpoDe = (b: Borrador): AplicarRevision => ({
	resumen: b.resumen
		.split('\n')
		.map(l => l.trim())
		.filter(Boolean),
	queBusca: nulo(b.queBusca),
	presupuesto: euros(b.presupuesto),
	capital: euros(b.capital),
	experiencia: nulo(b.experiencia),
	zonas: b.zonas
		.split(',')
		.map(z => z.trim())
		.filter(Boolean),
	dudas: nulo(b.dudas),
	financiacion: b.financiacion,
	siguientePaso: nulo(b.siguientePaso),
	tareas: b.tareas
		.filter(t => t.incluir && t.titulo.trim() !== '')
		.map(t => ({
			titulo: t.titulo.trim(),
			vence: FECHA_RE.test(t.vence.trim()) ? t.vence.trim() : null,
			descripcion: nulo(t.descripcion),
			hora: /^\d{2}:\d{2}$/.test(t.hora.trim()) ? t.hora.trim() : null,
		})),
	envios: b.envios
		.filter(e => e.incluir && (e.tipo !== 'informe' || e.assetId !== ''))
		.map(e => ({
			tipo: e.tipo,
			assetId: e.tipo === 'informe' ? e.assetId : null,
			canal: e.tipo === 'nda' ? e.canal : null,
		})),
	preferencias: b.preferencias,
})

// revisión de una llamada grabada: espera a la transcripción, enseña lo que propone la IA para
// que el comercial lo corrija, y al confirmar lo guarda en la ficha (nota, datos y tareas)
export default function RevisionDeLlamada() {
	const { id } = useLocalSearchParams<{ id: string }>()
	const router = useRouter()
	const colores = useColores()
	const [revision, setRevision] = useState<RevisionLlamada | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [borrador, setBorrador] = useState<Borrador | null>(null)
	const [guardando, setGuardando] = useState(false)
	const [hecho, setHecho] = useState<number | null>(null)
	const [avisosEnvio, setAvisosEnvio] = useState<string[]>([])
	const [verTexto, setVerTexto] = useState(false)
	const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
	const abierta = useRef(Date.now())
	const [subiendo, setSubiendo] = useState(false)

	const cargar = useCallback(() => {
		if (temporizador.current) clearTimeout(temporizador.current)
		getRevision(id)
			.then(r => {
				setSubiendo(false)
				setError(null)
				setRevision(r)
				if (r.estado === 'lista') setBorrador(b => b ?? borradorDe(r))
				if (r.estado === 'transcribiendo') temporizador.current = setTimeout(cargar, SONDEO_MS)
			})
			.catch((e: unknown) => {
				// recién colgada: la grabación aún se está subiendo → se sigue esperando (hasta 5 min)
				if (e instanceof ApiError && e.status === 404 && Date.now() - abierta.current < 5 * 60_000) {
					setSubiendo(true)
					temporizador.current = setTimeout(cargar, SONDEO_MS)
					return
				}
				setSubiendo(false)
				setError(e instanceof ApiError ? e.message : 'No se ha podido cargar.')
			})
	}, [id])

	useFocusEffect(
		useCallback(() => {
			cargar()
			return () => {
				if (temporizador.current) clearTimeout(temporizador.current)
			}
		}, [cargar]),
	)
	useEffect(
		() => () => {
			if (temporizador.current) clearTimeout(temporizador.current)
		},
		[],
	)

	const cambiar = <K extends keyof Borrador>(clave: K, valor: Borrador[K]) =>
		setBorrador(b => (b ? { ...b, [clave]: valor } : b))
	const cambiarTarea = (i: number, cambios: Partial<TareaEditable>) =>
		setBorrador(b =>
			b
				? {
						...b,
						tareas: b.tareas.map((t, j) => (j === i ? { ...t, ...cambios } : t)),
					}
				: b,
		)

	const guardar = async () => {
		if (!borrador) return
		setGuardando(true)
		try {
			const res = await aplicarRevision(id, cuerpoDe(borrador))
			setAvisosEnvio(
				(res.envios ?? []).map(e =>
					e.ok
						? `${ETIQUETA_ENVIO[e.tipo]}: enviado`
						: `${ETIQUETA_ENVIO[e.tipo]}: ${e.mensaje ?? 'no se ha podido'}`,
				),
			)
			setHecho(res.tareas)
		} catch (e) {
			setError(e instanceof ApiError ? e.message : 'No se ha podido guardar. Inténtalo de nuevo.')
		} finally {
			setGuardando(false)
		}
	}

	const titulo = 'Revisar llamada'

	if (error && !revision)
		return (
			<Pantalla titulo={titulo}>
				<EstadoError mensaje={error} onReintentar={cargar} />
			</Pantalla>
		)
	if (!revision && subiendo)
		return (
			<Pantalla titulo={titulo}>
				<Cargando texto="Subiendo la grabación de la llamada…" />
				<Boton texto="Avísame luego" variante="secundario" onPress={() => router.back()} />
			</Pantalla>
		)
	if (!revision)
		return (
			<Pantalla titulo={titulo}>
				<Cargando />
			</Pantalla>
		)

	const cliente = revision.clienteNombre ?? 'el cliente'
	const irAFicha = () =>
		revision.clienteId ? router.replace(`/clientes/${revision.clienteId}`) : router.back()

	if (hecho !== null || revision.estado === 'aplicada')
		return (
			<Pantalla titulo={titulo}>
				<View style={estilos.centro}>
					<Ionicons name="checkmark-circle" size={72} color={colores.exito} />
					<Texto variante="titulo" style={estilos.textoCentro}>
						Guardado en la ficha de {cliente}
					</Texto>
					{hecho !== null && hecho > 0 ? (
						<Texto variante="suave" style={estilos.textoCentro}>
							{hecho === 1 ? 'Se ha creado 1 tarea.' : `Se han creado ${String(hecho)} tareas.`}
						</Texto>
					) : null}
					{avisosEnvio.map(a => (
						<Texto key={a} variante="suave" style={estilos.textoCentro}>
							{a}
						</Texto>
					))}
				</View>
				<Boton texto="Ver la ficha" icono="person-outline" onPress={irAFicha} />
			</Pantalla>
		)

	if (revision.estado === 'transcribiendo')
		return (
			<Pantalla titulo={titulo}>
				<Cargando texto={`Escuchando la llamada con ${cliente}… suele tardar menos de un minuto.`} />
				<Boton texto="Avísame luego" variante="secundario" onPress={() => router.back()} />
			</Pantalla>
		)

	if (revision.estado === 'fallo' || revision.estado === 'sin_grabacion')
		return (
			<Pantalla titulo={titulo}>
				<EstadoVacio
					titulo="No se ha podido transcribir"
					texto={revision.error ?? 'Esta llamada no tiene grabación.'}
					icono="alert-circle-outline"
				/>
				<Boton texto="Volver" variante="secundario" onPress={() => router.back()} />
			</Pantalla>
		)

	if (!borrador) return <Cargando />

	return (
		<Pantalla titulo={titulo}>
			<Tarjeta variante="destacada">
				<Texto variante="subtitulo">Llamada con {cliente}</Texto>
				<Texto variante="suave">
					{revision.iaFallo
						? 'La IA no ha podido proponer nada: escribe tú el resumen con la transcripción.'
						: 'Revisa lo que ha sacado la IA, corrige lo que haga falta y guárdalo en la ficha.'}
				</Texto>
			</Tarjeta>
			{error ? <Texto style={{ color: colores.peligro }}>{error}</Texto> : null}

			{revision.audioUrl ? (
				<Boton
					texto="Escuchar la grabación"
					icono="play-circle-outline"
					variante="secundario"
					onPress={() => void WebBrowser.openBrowserAsync(revision.audioUrl ?? '')}
				/>
			) : null}

			{revision.corta ? (
				<Aviso tono="aviso" titulo="Llamada sin conversación">
					Muy corta, buzón o se cortó: no hay nada que analizar. Puedes guardarla igualmente.
				</Aviso>
			) : null}

			{revision.resultadoAuto ? (
				<Aviso
					tono={revision.resultadoAuto === 'contesto' ? 'exito' : 'aviso'}
					titulo={
						revision.resultadoAuto === 'contesto' ? 'Lo ha cogido' : 'No lo cogió (buzón o sin respuesta)'
					}
				>
					Lo deduce la IA de la grabación y queda apuntado en la llamada.
				</Aviso>
			) : null}

			{revision.puntuacion ? <Valoracion p={revision.puntuacion} /> : null}

			{revision.transcripcion ? (
				<Seccion titulo="Transcripción">
					<Pressable onPress={() => setVerTexto(v => !v)} accessibilityRole="button">
						<Texto variante="suave" numberOfLines={verTexto ? undefined : 8}>
							{revision.transcripcion}
						</Texto>
						<Texto style={{ color: colores.primario }}>{verTexto ? 'Ver menos' : 'Ver entera'}</Texto>
					</Pressable>
				</Seccion>
			) : null}

			<Seccion titulo="Resumen">
				<Campo
					etiqueta="Una frase por línea"
					value={borrador.resumen}
					onChangeText={v => cambiar('resumen', v)}
					multiline
				/>
			</Seccion>

			<Seccion titulo="Tareas">
				{borrador.tareas.length === 0 ? <Texto variante="suave">La IA no ha visto tareas.</Texto> : null}
				{borrador.tareas.map((t, i) => (
					<Tarjeta key={String(i)} variante="plana">
						<View style={estilos.filaTarea}>
							<Texto variante="fuerte" style={estilos.flex}>
								{t.incluir ? 'Se creará' : 'No se creará'}
							</Texto>
							<Switch value={t.incluir} onValueChange={v => cambiarTarea(i, { incluir: v })} />
						</View>
						<Campo etiqueta="Tarea" value={t.titulo} onChangeText={v => cambiarTarea(i, { titulo: v })} />
						<Campo
							etiqueta="Fecha (AAAA-MM-DD)"
							value={t.vence}
							onChangeText={v => cambiarTarea(i, { vence: v })}
							autoCapitalize="none"
						/>
						<Campo
							etiqueta="Hora (HH:MM, opcional)"
							value={t.hora}
							onChangeText={v => cambiarTarea(i, { hora: v })}
							autoCapitalize="none"
						/>
						{t.cita ? <Cita texto={t.cita} /> : null}
					</Tarjeta>
				))}
				<Boton
					texto="Añadir tarea"
					icono="add"
					variante="fantasma"
					tamano="compacto"
					onPress={() =>
						cambiar('tareas', [
							...borrador.tareas,
							{ incluir: true, titulo: '', vence: '', descripcion: '', hora: '', cita: null },
						])
					}
				/>
			</Seccion>

			<Seccion titulo="Envíos al cliente">
				{borrador.envios.length === 0 ? (
					<Texto variante="suave">En la llamada no se acordó enviar nada.</Texto>
				) : null}
				{borrador.envios.map((e, i) => (
					<Tarjeta key={`${e.tipo}-${String(i)}`} variante="plana">
						<View style={estilos.filaTarea}>
							<Texto variante="fuerte" style={estilos.flex}>
								{ETIQUETA_ENVIO[e.tipo]}
							</Texto>
							<Switch
								value={e.incluir}
								onValueChange={v =>
									cambiar(
										'envios',
										borrador.envios.map((x, j) => (j === i ? { ...x, incluir: v } : x)),
									)
								}
							/>
						</View>
						{e.cita ? <Cita texto={e.cita} /> : null}
						{e.tipo === 'nda' ? (
							<View style={estilos.chips}>
								{(['whatsapp', 'email'] as const).map(c => (
									<Boton
										key={c}
										texto={c === 'whatsapp' ? 'WhatsApp' : 'Correo'}
										tamano="compacto"
										ancho={false}
										variante={e.canal === c ? 'primario' : 'secundario'}
										onPress={() =>
											cambiar(
												'envios',
												borrador.envios.map((x, j) => (j === i ? { ...x, canal: c } : x)),
											)
										}
									/>
								))}
							</View>
						) : null}
						{e.tipo === 'informe' ? (
							<View style={estilos.chips}>
								{(revision.activos ?? []).length === 0 ? (
									<Texto variante="suave">El cliente no tiene activos en su ficha.</Texto>
								) : null}
								{(revision.activos ?? []).map(a => (
									<Boton
										key={a.id}
										texto={a.titulo}
										tamano="compacto"
										ancho={false}
										variante={e.assetId === a.id ? 'primario' : 'secundario'}
										onPress={() =>
											cambiar(
												'envios',
												borrador.envios.map((x, j) => (j === i ? { ...x, assetId: a.id } : x)),
											)
										}
									/>
								))}
							</View>
						) : null}
					</Tarjeta>
				))}
				<View style={estilos.chips}>
					{(['nda', 'homologacion', 'financiacion', 'informe'] as const).map(tipo => (
						<Boton
							key={tipo}
							texto={`+ ${ETIQUETA_ENVIO[tipo].replace('Enviar ', '')}`}
							variante="fantasma"
							tamano="compacto"
							ancho={false}
							onPress={() =>
								cambiar('envios', [
									...borrador.envios,
									{
										incluir: true,
										tipo,
										assetId: tipo === 'informe' ? activoParecido(null, revision.activos ?? []) : '',
										cita: null,
										canal: 'whatsapp',
									},
								])
							}
						/>
					))}
				</View>
			</Seccion>

			<Seccion titulo="Datos del cliente">
				<Campo etiqueta="Qué busca" value={borrador.queBusca} onChangeText={v => cambiar('queBusca', v)} />
				<Campo
					etiqueta="Presupuesto (€)"
					value={borrador.presupuesto}
					onChangeText={v => cambiar('presupuesto', v)}
					keyboardType="number-pad"
				/>
				<Campo
					etiqueta="Capital para la entrada (€)"
					value={borrador.capital}
					onChangeText={v => cambiar('capital', v)}
					keyboardType="number-pad"
				/>
				<Campo
					etiqueta="Zonas (separadas por comas)"
					value={borrador.zonas}
					onChangeText={v => cambiar('zonas', v)}
				/>
				<Campo
					etiqueta="Experiencia"
					value={borrador.experiencia}
					onChangeText={v => cambiar('experiencia', v)}
				/>
				<Campo etiqueta="Dudas" value={borrador.dudas} onChangeText={v => cambiar('dudas', v)} multiline />
				<Texto variante="fuerte">¿Necesita financiación?</Texto>
				<View style={estilos.chips}>
					{(['si', 'no', null] as const).map(v => (
						<Boton
							key={String(v)}
							texto={v === 'si' ? 'Sí' : v === 'no' ? 'No' : 'No se sabe'}
							variante={borrador.financiacion === v ? 'primario' : 'secundario'}
							tamano="compacto"
							ancho={false}
							onPress={() => cambiar('financiacion', v)}
						/>
					))}
				</View>
				<Campo
					etiqueta="Siguiente paso"
					value={borrador.siguientePaso}
					onChangeText={v => cambiar('siguientePaso', v)}
				/>
			</Seccion>

			<Seccion titulo="Preferencias del cliente">
				{(Object.keys(OPCIONES) as (keyof Preferencias)[]).map(clave => {
					const valor = borrador.preferencias[clave]
					const esLista = Array.isArray(valor)
					return (
						<View key={clave} style={estilos.pref}>
							<Texto variante="fuerte">{TITULO_PREF[clave]}</Texto>
							<View style={estilos.chips}>
								{OPCIONES[clave].map(o => {
									const marcado = esLista ? valor.includes(o.value) : valor === o.value
									return (
										<Boton
											key={o.value}
											texto={o.label}
											tamano="compacto"
											ancho={false}
											variante={marcado ? 'primario' : 'secundario'}
											onPress={() => {
												const actual = borrador.preferencias
												const nuevo = esLista
													? marcado
														? valor.filter(v => v !== o.value)
														: [...valor, o.value]
													: marcado
														? null
														: o.value
												cambiar('preferencias', { ...actual, [clave]: nuevo })
											}}
										/>
									)
								})}
							</View>
						</View>
					)
				})}
			</Seccion>

			<Boton
				texto="Guardar en la ficha"
				icono="checkmark"
				cargando={guardando}
				onPress={() => void guardar()}
			/>
			<Boton texto="Ahora no" variante="secundario" onPress={() => router.back()} />
		</Pantalla>
	)
}

// frase literal de la llamada en la que se basa la sugerencia
const Cita = ({ texto }: { texto: string }) => (
	<Texto variante="pequeno" style={estilos.cita}>
		«{texto}»
	</Texto>
)

// valoración comercial de la llamada: nota grande, criterios con barra y consejos
const Valoracion = ({ p }: { p: PuntuacionLlamada }) => {
	const colores = useColores()
	const color = (n: number): string => (n >= 7.5 ? colores.exito : n >= 5 ? colores.aviso : colores.peligro)
	return (
		<Seccion titulo="Valoración de la llamada">
			<Tarjeta variante="plana">
				<View style={estilos.filaTarea}>
					<View style={[estilos.nota, { borderColor: color(p.nota) }]}>
						<Texto variante="titulo" style={{ color: color(p.nota) }}>
							{p.nota.toLocaleString('es-ES', { maximumFractionDigits: 1 })}
						</Texto>
						<Texto variante="pequeno">/ 10</Texto>
					</View>
					<View style={[estilos.flex, { gap: ESPACIO.s }]}>
						{p.criterios.map(c => (
							<View key={c.clave}>
								<View style={estilos.filaTarea}>
									<Texto variante="pequeno" style={estilos.flex}>
										{c.etiqueta}
									</Texto>
									<Texto variante="pequeno">{String(c.nota)}</Texto>
								</View>
								<View style={[estilos.barra, { backgroundColor: colores.borde }]}>
									<View
										style={[
											estilos.barraLlena,
											{ width: `${String(c.nota * 10)}%`, backgroundColor: color(c.nota) },
										]}
									/>
								</View>
							</View>
						))}
					</View>
				</View>
				{p.bien.length > 0 ? (
					<View style={{ gap: ESPACIO.xs }}>
						<Texto variante="fuerte" style={{ color: colores.exito }}>
							Bien hecho
						</Texto>
						{p.bien.map(b => (
							<Texto key={b}>· {b}</Texto>
						))}
					</View>
				) : null}
				{p.mejorar.length > 0 ? (
					<View style={{ gap: ESPACIO.xs }}>
						<Texto variante="fuerte" style={{ color: colores.aviso }}>
							Para la próxima
						</Texto>
						{p.mejorar.map(m => (
							<Texto key={m}>• {m}</Texto>
						))}
					</View>
				) : null}
			</Tarjeta>
		</Seccion>
	)
}

const estilos = StyleSheet.create({
	cita: { fontStyle: 'italic' },
	nota: {
		width: 72,
		height: 72,
		borderRadius: 36,
		borderWidth: 4,
		alignItems: 'center',
		justifyContent: 'center',
	},
	barra: { height: 6, borderRadius: 3, overflow: 'hidden' },
	barraLlena: { height: 6, borderRadius: 3 },
	centro: { alignItems: 'center', gap: ESPACIO.m, paddingVertical: ESPACIO.xl },
	textoCentro: { textAlign: 'center' },
	flex: { flex: 1 },
	filaTarea: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	pref: { gap: ESPACIO.s, marginBottom: ESPACIO.s },
})
