import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState, Platform } from 'react-native'

import { ApiError } from '@/api/cliente'
import { confirmarGrabacion, pedirSubidaGrabacion } from '@/api/grabaciones'
import { elegirGrabacion, tipoDe, VENTANA_MS } from '@/grabaciones/buscar'
import { grabacionesDisponibles, tienePermiso } from '@/grabaciones/permiso'

import { TeseliaGrabaciones } from '../../modules/grabaciones'

export type EstadoTrabajo =
	| 'esperando' // waiting for the next try
	| 'sin_permiso' // no audio permission yet: waits without spending tries
	| 'subiendo'
	| 'subida' // done
	| 'sin_grabacion' // the dialer never wrote a recording for this call
	| 'error' // gave up

export type Trabajo = {
	llamadaId: string
	telefono: string | null
	inicioMs: number
	finMs: number | null
	creadoMs: number
	intentos: number
	siguienteMs: number
	estado: EstadoTrabajo
	mensaje: string | null
	// once chosen, the same file is kept for every retry
	uri: string | null
	nombreFichero: string | null
	// set after the PUT succeeded: only the confirmation is left
	path: string | null
	subidoMs: number | null
}

const CLAVE = 'teselia.grabaciones.cola.v1'
const MAX_INTENTOS = 25
// the dialer writes the file right after hanging up; after this long there is no recording
const ESPERA_MAX_GRABACION_MS = 30 * 60 * 1000
// finished jobs shown on the screen (last ones)
const MAX_HECHOS = 20

let trabajos: Trabajo[] = []
let cargada: Promise<void> | null = null
let procesando = false
let temporizador: ReturnType<typeof setTimeout> | null = null
const oyentes = new Set<(lista: Trabajo[]) => void>()

const terminado = (t: Trabajo): boolean =>
	t.estado === 'subida' || t.estado === 'sin_grabacion' || t.estado === 'error'

const avisar = () => {
	const copia = trabajos.map(t => ({ ...t }))
	for (const oyente of oyentes) oyente(copia)
}

const guardar = async () => {
	const pendientes = trabajos.filter(t => !terminado(t))
	const hechos = trabajos
		.filter(terminado)
		.sort((a, b) => b.creadoMs - a.creadoMs)
		.slice(0, MAX_HECHOS)
	trabajos = [...pendientes, ...hechos]
	avisar()
	try {
		await AsyncStorage.setItem(CLAVE, JSON.stringify(trabajos))
	} catch {
		// storage full or unavailable: the queue keeps living in memory
	}
}

const cargar = (): Promise<void> => {
	cargada ??= (async () => {
		try {
			const texto = await AsyncStorage.getItem(CLAVE)
			const leidos = texto === null ? [] : (JSON.parse(texto) as Trabajo[])
			// a job cut while uploading (app closed) goes back to the queue
			trabajos = leidos.map(t => (t.estado === 'subiendo' ? { ...t, estado: 'esperando' } : t))
		} catch {
			trabajos = []
		}
		avisar()
	})()
	return cargada
}

// 20 s, 40 s, 80 s … up to 15 min
const espera = (intentos: number): number => Math.min(20_000 * 2 ** Math.max(0, intentos - 1), 15 * 60_000)

const actualiza = (llamadaId: string, cambios: Partial<Trabajo>) => {
	trabajos = trabajos.map(t => (t.llamadaId === llamadaId ? { ...t, ...cambios } : t))
}

const fallo = (t: Trabajo, mensaje: string, gastaIntento = true): Partial<Trabajo> => {
	const intentos = gastaIntento ? t.intentos + 1 : t.intentos
	if (intentos >= MAX_INTENTOS) return { intentos, estado: 'error', mensaje }
	return { intentos, estado: 'esperando', mensaje, siguienteMs: Date.now() + espera(intentos) }
}

// 4xx (except 401/408/429) will not get better by retrying
const definitivo = (error: unknown): boolean =>
	error instanceof ApiError &&
	error.status >= 400 &&
	error.status < 500 &&
	![401, 408, 429].includes(error.status)

const mensajeDe = (error: unknown): string =>
	error instanceof Error && error.message !== '' ? error.message : 'Algo ha fallado.'

const procesaUno = async (t: Trabajo): Promise<Partial<Trabajo>> => {
	const nativo = TeseliaGrabaciones
	if (nativo === null) return { estado: 'error', mensaje: 'Esta versión de la app no puede subir grabaciones.' }
	if (!(await tienePermiso())) {
		return { ...fallo(t, 'Falta el permiso para leer los audios.', false), estado: 'sin_permiso' }
	}

	try {
		// 1. find the recording (only the first time: then the same file is reused)
		let uri = t.uri
		let nombreFichero = t.nombreFichero
		let tipo = 'audio/mp4'
		let tamano = 0
		if (t.path === null) {
			const fin = t.finMs ?? t.inicioMs
			const audios = await nativo.buscarAudios(t.inicioMs - VENTANA_MS, fin + VENTANA_MS + 60_000)
			const usadas = new Set(
				trabajos.filter(o => o.llamadaId !== t.llamadaId && o.uri !== null).map(o => o.uri as string),
			)
			const elegido =
				uri === null
					? elegirGrabacion(audios, t.telefono, t.inicioMs, t.finMs, usadas)?.audio
					: audios.find(a => a.uri === uri)
			if (elegido === undefined) {
				if (Date.now() - fin > ESPERA_MAX_GRABACION_MS) {
					return { estado: 'sin_grabacion', mensaje: 'No se ha encontrado la grabación de esta llamada.' }
				}
				return fallo(t, 'Esperando a que el móvil guarde la grabación.')
			}
			uri = elegido.uri
			nombreFichero = elegido.nombre
			tipo = tipoDe(elegido)
			tamano = elegido.tamano
			actualiza(t.llamadaId, { uri, nombreFichero, estado: 'subiendo', mensaje: null })
			void guardar()

			// 2. signed url + 3. upload
			const subida = await pedirSubidaGrabacion(t.llamadaId, { contentType: tipo, tamano })
			const status = await nativo.subirAudio(uri, subida.uploadUrl, tipo)
			if (status < 200 || status >= 300) return fallo({ ...t, uri, nombreFichero }, `La subida ha fallado (${status}).`)
			actualiza(t.llamadaId, { path: subida.path, subidoMs: Date.now() })
			await guardar()
			// 4. confirm
			await confirmarGrabacion(t.llamadaId, { path: subida.path })
			return { estado: 'subida', mensaje: null, path: subida.path }
		}

		// upload done in a previous try: only the confirmation is left
		await confirmarGrabacion(t.llamadaId, { path: t.path })
		return { estado: 'subida', mensaje: null }
	} catch (error) {
		if (definitivo(error)) return { estado: 'error', mensaje: mensajeDe(error) }
		const actual = trabajos.find(o => o.llamadaId === t.llamadaId) ?? t
		return fallo(actual, mensajeDe(error))
	}
}

const programa = () => {
	if (temporizador !== null) clearTimeout(temporizador)
	temporizador = null
	const proximos = trabajos.filter(t => t.estado === 'esperando' || t.estado === 'sin_permiso')
	if (proximos.length === 0) return
	const cuando = Math.min(...proximos.map(t => t.siguienteMs))
	temporizador = setTimeout(() => void procesarCola(), Math.max(1_000, cuando - Date.now()))
}

// runs every due job once; safe to call any time (it never runs twice at the same time)
export const procesarCola = async (forzar = false): Promise<void> => {
	if (!grabacionesDisponibles()) return
	await cargar()
	if (procesando) return
	procesando = true
	try {
		const ahora = Date.now()
		const debidos = trabajos.filter(
			t => (t.estado === 'esperando' || t.estado === 'sin_permiso') && (forzar || t.siguienteMs <= ahora),
		)
		for (const t of debidos) {
			const actual = trabajos.find(o => o.llamadaId === t.llamadaId)
			if (actual === undefined) continue
			actualiza(t.llamadaId, { estado: 'subiendo' })
			avisar()
			const cambios = await procesaUno(actual)
			actualiza(t.llamadaId, cambios)
			await guardar()
		}
	} finally {
		procesando = false
		programa()
	}
}

export const encolar = async (
	nuevo: Pick<Trabajo, 'llamadaId' | 'telefono' | 'inicioMs' | 'finMs'>,
): Promise<void> => {
	await cargar()
	if (trabajos.some(t => t.llamadaId === nuevo.llamadaId && !terminado(t))) return
	trabajos = [
		...trabajos.filter(t => t.llamadaId !== nuevo.llamadaId),
		{
			...nuevo,
			creadoMs: Date.now(),
			intentos: 0,
			// give the dialer a few seconds to close the file
			siguienteMs: Date.now() + 8_000,
			estado: 'esperando',
			mensaje: null,
			uri: null,
			nombreFichero: null,
			path: null,
			subidoMs: null,
		},
	]
	await guardar()
	programa()
}

export const borrarTerminados = async (): Promise<void> => {
	await cargar()
	trabajos = trabajos.filter(t => !terminado(t))
	await guardar()
}

export const escucharCola = (oyente: (lista: Trabajo[]) => void): (() => void) => {
	oyentes.add(oyente)
	void cargar().then(() => oyente(trabajos.map(t => ({ ...t }))))
	return () => {
		oyentes.delete(oyente)
	}
}

let arrancada = false
// starts the queue once: process now and every time the app comes back to the foreground
export const arrancarCola = () => {
	if (arrancada || Platform.OS !== 'android' || !grabacionesDisponibles()) return
	arrancada = true
	void procesarCola()
	AppState.addEventListener('change', estado => {
		if (estado === 'active') void procesarCola()
	})
}
