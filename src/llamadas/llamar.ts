// llamar con la sim del móvil y seguir la llamada hasta que cuelga.
// android: directo por la sim (ACTION_CALL, permiso CALL_PHONE); si lo niega, `tel:` (marcador).
// iphone: `tel:` (ios pide confirmar) y CXCallObserver para saber cuándo conecta y cuelga.
// al colgar queda una llamada «pendiente» que la hoja de resultado registra en la ficha.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import { AppState, Linking, PermissionsAndroid, Platform } from 'react-native'

import { ApiError } from '@/api/cliente'
import { registrarLlamada } from '@/api/llamadas'
import { armarGrabacionAutomatica } from '@/grabaciones/grabacion-automatica'

import { TeseliaLlamadas } from '../../modules/teselia-llamadas'

import type { Id } from '@/api/tipos'
import type {
	EnlaceHorarios,
	NuevaLlamada,
	PlataformaLlamada,
	RespuestasGuion,
	ResultadoLlamada,
} from '@/api/llamadas'
import type { EventoEstadoLlamada } from '../../modules/teselia-llamadas'
import type { AppStateStatus } from 'react-native'

export type DatosLlamada = {
	clienteId: Id
	telefono: string
	nombre: string
	origen?: 'app' | 'portatil'
	solicitudId?: string | null
}

type LlamadaEnCurso = DatosLlamada & {
	numero: string
	plataforma: PlataformaLlamada
	directa: boolean
	// true si el módulo nativo está avisando del estado del teléfono
	conSeguimiento: boolean
	// epoch ms
	pedidaEn: number
	marcandoEn: number | null
	conectadaEn: number | null
}

// llamada colgada que falta registrar (se guarda en el móvil por si se cierra la app)
export type LlamadaTerminada = DatosLlamada & {
	numero: string
	plataforma: PlataformaLlamada
	directa: boolean
	inicio: string
	fin: string
	duracionSeg: number | null
	// sugerencia para la hoja (ios sabe si no llegó a conectar)
	resultadoSugerido: ResultadoLlamada | null
}

export type LlamadaRegistrada = LlamadaTerminada & {
	id: Id
	resultado: ResultadoLlamada | null
}

type Estado = {
	enCurso: LlamadaEnCurso | null
	pendiente: LlamadaTerminada | null
}

const CLAVE_PENDIENTE = 'teselia.llamadas.pendiente'
// a partir de aquí una llamada conectada se da por contestada (un buzón de voz corta antes)
export const SEGUNDOS_CONTESTO = 40
// tras volver a la app, margen para que lleguen los avisos nativos antes de dar la llamada por colgada
const ESPERA_AL_VOLVER_MS = 1500

let estado: Estado = { enCurso: null, pendiente: null }
const oyentes = new Set<() => void>()
const oyentesRegistro = new Set<(llamada: LlamadaRegistrada) => void>()

const cambia = (nuevo: Partial<Estado>) => {
	estado = { ...estado, ...nuevo }
	for (const oyente of oyentes) oyente()
}

const suscribe = (oyente: () => void) => {
	oyentes.add(oyente)
	return () => {
		oyentes.delete(oyente)
	}
}

const leeEstado = (): Estado => estado

export const useLlamadas = (): Estado => useSyncExternalStore(suscribe, leeEstado)

// para quien necesite saber que una llamada ya está en la ficha (p. ej. subir la grabación)
export const alRegistrarLlamada = (oyente: (llamada: LlamadaRegistrada) => void) => {
	oyentesRegistro.add(oyente)
	return () => {
		oyentesRegistro.delete(oyente)
	}
}

// solo dígitos y un + inicial: lo que entiende ACTION_CALL / tel:
export const limpiaTelefono = (telefono: string): string => {
	const recortado = telefono.trim()
	const digitos = recortado.replace(/[^\d]/g, '')
	return recortado.startsWith('+') ? `+${digitos}` : digitos
}

const plataforma = (): PlataformaLlamada => (Platform.OS === 'ios' ? 'ios' : 'android')

// --- pendiente persistida ---

const guardaPendiente = async (pendiente: LlamadaTerminada | null) => {
	try {
		if (pendiente === null) await AsyncStorage.removeItem(CLAVE_PENDIENTE)
		else await AsyncStorage.setItem(CLAVE_PENDIENTE, JSON.stringify(pendiente))
	} catch {
		// sin almacenamiento la hoja sigue en memoria; solo se pierde si se cierra la app
	}
}

let pendienteCargada = false

// al arrancar: si quedó una llamada sin registrar, vuelve a enseñar la hoja
export const cargaPendiente = async () => {
	if (pendienteCargada) return
	pendienteCargada = true
	try {
		const texto = await AsyncStorage.getItem(CLAVE_PENDIENTE)
		if (texto !== null && estado.pendiente === null) {
			cambia({ pendiente: JSON.parse(texto) as LlamadaTerminada })
		}
	} catch {
		// dato corrupto: se descarta
		await guardaPendiente(null)
	}
}

// --- seguimiento ---

let subEstado: { remove: () => void } | null = null
let subApp: { remove: () => void } | null = null
let salioDeLaApp = false
// ios: si la app llegó a ir al fondo es que se aceptó la confirmación y se marcó
let fueAlFondo = false
let temporizadorVuelta: ReturnType<typeof setTimeout> | null = null

const paraSeguimiento = () => {
	subEstado?.remove()
	subEstado = null
	subApp?.remove()
	subApp = null
	salioDeLaApp = false
	fueAlFondo = false
	if (temporizadorVuelta !== null) clearTimeout(temporizadorVuelta)
	temporizadorVuelta = null
	void TeseliaLlamadas?.pararEscucha().catch(() => undefined)
}

const segundos = (desde: number, hasta: number): number => Math.max(0, Math.round((hasta - desde) / 1000))

const termina = (fin: number) => {
	const llamada = estado.enCurso
	if (llamada === null) return
	const marcoEnIos = llamada.plataforma === 'ios' && fueAlFondo
	paraSeguimiento()

	// con seguimiento y sin señal de que llegó a marcar = la canceló (confirmación de ios o el marcador)
	const sinSenal = llamada.marcandoEn === null && llamada.conectadaEn === null
	if (llamada.conSeguimiento && sinSenal && !marcoEnIos) {
		cambia({ enCurso: null })
		return
	}

	const inicio = llamada.marcandoEn ?? llamada.pedidaEn
	let duracionSeg: number | null = null
	let resultadoSugerido: ResultadoLlamada | null = null
	// sin ningún aviso nativo (ios suspendido) no se sabe la duración
	if (llamada.conSeguimiento && !sinSenal) {
		if (llamada.plataforma === 'ios') {
			duracionSeg = llamada.conectadaEn === null ? 0 : segundos(llamada.conectadaEn, fin)
			if (llamada.conectadaEn === null) resultadoSugerido = 'no_contesto'
		} else {
			// android solo sabe cuándo se descuelga y se cuelga (incluye los tonos)
			duracionSeg = segundos(inicio, fin)
		}
	}

	// más de 40 s conectada no es un buzón: se da por «Contestó» (la hoja lo guarda sola)
	if (resultadoSugerido === null && duracionSeg !== null && duracionSeg >= SEGUNDOS_CONTESTO)
		resultadoSugerido = 'contesto'

	const pendiente: LlamadaTerminada = {
		clienteId: llamada.clienteId,
		telefono: llamada.telefono,
		nombre: llamada.nombre,
		origen: llamada.origen ?? 'app',
		solicitudId: llamada.solicitudId ?? null,
		numero: llamada.numero,
		plataforma: llamada.plataforma,
		directa: llamada.directa,
		inicio: new Date(inicio).toISOString(),
		fin: new Date(fin).toISOString(),
		duracionSeg,
		resultadoSugerido,
	}
	cambia({ enCurso: null, pendiente })
	void guardaPendiente(pendiente)
}

const alCambiarEstado = (evento: EventoEstadoLlamada) => {
	const llamada = estado.enCurso
	if (llamada === null) return
	// una llamada que te hacen no es la que se está haciendo desde la app
	if (evento.saliente === false) return
	if (evento.estado === 'marcando') {
		if (llamada.marcandoEn === null) cambia({ enCurso: { ...llamada, marcandoEn: evento.momento } })
	} else if (evento.estado === 'conectada') {
		cambia({
			enCurso: {
				...llamada,
				marcandoEn: llamada.marcandoEn ?? evento.momento,
				conectadaEn: llamada.conectadaEn ?? evento.momento,
			},
		})
	} else if (evento.estado === 'colgada') {
		termina(evento.momento)
	}
}

// red de seguridad: al volver a la app, si el teléfono ya no está en llamada, se da por colgada
// (ios no siempre avisa mientras la app está suspendida; sin módulo nativo es la única pista)
const alCambiarApp = (estadoApp: AppStateStatus) => {
	if (estado.enCurso === null) return
	if (estadoApp !== 'active') {
		salioDeLaApp = true
		if (estadoApp === 'background') fueAlFondo = true
		return
	}
	if (!salioDeLaApp) return
	if (temporizadorVuelta !== null) clearTimeout(temporizadorVuelta)
	temporizadorVuelta = setTimeout(() => {
		temporizadorVuelta = null
		if (estado.enCurso === null) return
		let sigue = false
		try {
			sigue = TeseliaLlamadas?.hayLlamadaEnCurso() ?? false
		} catch {
			sigue = false
		}
		if (!sigue) termina(Date.now())
	}, ESPERA_AL_VOLVER_MS)
}

// --- permisos (android) ---

const pidePermisosAndroid = async (): Promise<{
	llamar: boolean
	estado: boolean
}> => {
	const { CALL_PHONE, READ_PHONE_STATE } = PermissionsAndroid.PERMISSIONS
	try {
		const ya = await Promise.all([
			PermissionsAndroid.check(CALL_PHONE),
			PermissionsAndroid.check(READ_PHONE_STATE),
		])
		if (ya[0] && ya[1]) return { llamar: true, estado: true }
		const r = await PermissionsAndroid.requestMultiple([CALL_PHONE, READ_PHONE_STATE])
		const concedido = PermissionsAndroid.RESULTS.GRANTED
		return {
			llamar: r[CALL_PHONE] === concedido,
			estado: r[READ_PHONE_STATE] === concedido,
		}
	} catch {
		return { llamar: false, estado: false }
	}
}

const abreMarcador = async (numero: string) => {
	try {
		await Linking.openURL(`tel:${numero}`)
	} catch {
		throw new Error('Este móvil no puede hacer llamadas.')
	}
}

export type ResultadoInicio = { modo: 'directa' | 'marcador' }

// lanza la llamada; lanza Error con un mensaje en español listo para enseñar
export const iniciarLlamada = async (datos: DatosLlamada): Promise<ResultadoInicio> => {
	if (Platform.OS === 'web') throw new Error('Las llamadas solo funcionan en el móvil.')
	if (estado.enCurso !== null) throw new Error('Ya hay una llamada en curso.')
	if (estado.pendiente !== null) throw new Error('Antes, apunta cómo fue la llamada anterior.')
	const numero = limpiaTelefono(datos.telefono)
	if (numero.replace('+', '').length < 3) throw new Error('Este cliente no tiene un teléfono válido.')

	const so = plataforma()
	let puedeDirecto = false
	let puedeSeguir = TeseliaLlamadas !== null
	if (so === 'android') {
		const permisos = await pidePermisosAndroid()
		puedeDirecto = permisos.llamar && (TeseliaLlamadas?.puedeLlamarDirecto() ?? false)
		// android 12+ necesita READ_PHONE_STATE para escuchar el estado (el módulo lo comprueba)
		puedeSeguir = puedeSeguir && (permisos.estado || Number(Platform.Version) < 31)
	}

	let conSeguimiento = false
	if (puedeSeguir && TeseliaLlamadas !== null) {
		conSeguimiento = await TeseliaLlamadas.empezarEscucha().catch(() => false)
		if (conSeguimiento) {
			subEstado?.remove()
			subEstado = TeseliaLlamadas.addListener('onEstadoLlamada', alCambiarEstado)
		}
	}
	subApp?.remove()
	salioDeLaApp = false
	fueAlFondo = false
	subApp = AppState.addEventListener('change', alCambiarApp)

	cambia({
		enCurso: {
			...datos,
			numero,
			plataforma: so,
			directa: false,
			conSeguimiento,
			pedidaEn: Date.now(),
			marcandoEn: null,
			conectadaEn: null,
		},
	})

	// android sin grabador en el marcador: la grabación propia de la app graba ESTA llamada
	armarGrabacionAutomatica()
	try {
		if (puedeDirecto && TeseliaLlamadas !== null) {
			const ok = await TeseliaLlamadas.llamarDirecto(numero).catch(() => false)
			if (ok) {
				// `estado` ha cambiado tras el await: se relee (ts lo daría por null por el control de arriba)
				const actual = leeEstado().enCurso
				if (actual !== null) cambia({ enCurso: { ...actual, directa: true } })
				return { modo: 'directa' }
			}
		}
		await abreMarcador(numero)
		return { modo: 'marcador' }
	} catch (error) {
		paraSeguimiento()
		cambia({ enCurso: null })
		throw error
	}
}

// la hoja de resultado: registra la llamada pendiente en la ficha del cliente. devuelve cómo fue
// el WhatsApp del enlace de horarios («No contestó»), o null si no tocaba
export const guardarResultado = async (
	resultado: ResultadoLlamada,
	nota: string,
	guion: RespuestasGuion | null,
): Promise<{ enlace: EnlaceHorarios | null; id: Id } | null> => {
	const pendiente = estado.pendiente
	if (pendiente === null) return null
	const notaLimpia = nota.trim()
	const cuerpo: NuevaLlamada = {
		clienteId: pendiente.clienteId,
		telefono: pendiente.telefono,
		inicio: pendiente.inicio,
		fin: pendiente.fin,
		duracionSeg: pendiente.duracionSeg,
		resultado,
		plataforma: pendiente.plataforma,
		nota: notaLimpia === '' ? null : notaLimpia,
		guion: resultado === 'contesto' ? guion : null,
		origen: pendiente.origen ?? 'app',
		solicitudId: pendiente.solicitudId ?? null,
		directa: pendiente.directa,
	}
	try {
		const { id, enlaceHorarios } = await registrarLlamada(cuerpo)
		cambia({ pendiente: null })
		await guardaPendiente(null)
		const registrada: LlamadaRegistrada = { ...pendiente, id, resultado }
		for (const oyente of oyentesRegistro) {
			try {
				oyente(registrada)
			} catch {
				// un oyente roto no debe deshacer el registro
			}
		}
		return { enlace: enlaceHorarios, id }
	} catch (error) {
		throw new Error(
			error instanceof ApiError ? error.message : 'No se ha podido guardar la llamada. Inténtalo de nuevo.',
		)
	}
}

// descartar sin registrar (p. ej. se marcó por error)
// llamada que hizo el servicio nativo (pedida desde el portátil con la app cerrada): al abrir la
// app se convierte en la llamada pendiente de registrar, igual que una hecha desde la app
export const registrarLlamadaNativa = async (json: string): Promise<void> => {
	let l: Record<string, unknown>
	try {
		l = JSON.parse(json) as Record<string, unknown>
	} catch {
		return
	}
	const num = (v: unknown): number | null => (typeof v === 'number' ? v : null)
	const inicio = num(l.inicio)
	const fin = num(l.fin)
	if (typeof l.clienteId !== 'string' || inicio === null || fin === null || estado.pendiente !== null) return
	const pendiente: LlamadaTerminada = {
		clienteId: l.clienteId,
		telefono: typeof l.telefono === 'string' ? l.telefono : '',
		nombre: typeof l.nombre === 'string' ? l.nombre : 'el cliente',
		origen: 'portatil',
		solicitudId: typeof l.solicitudId === 'string' ? l.solicitudId : null,
		numero: typeof l.numero === 'string' ? l.numero : '',
		plataforma: 'android',
		directa: true,
		inicio: new Date(inicio).toISOString(),
		fin: new Date(fin).toISOString(),
		duracionSeg: Math.max(0, Math.round((fin - inicio) / 1000)),
		resultadoSugerido: Math.round((fin - inicio) / 1000) >= SEGUNDOS_CONTESTO ? 'contesto' : null,
	}
	cambia({ pendiente })
	await guardaPendiente(pendiente)
}

export const descartarPendiente = () => {
	cambia({ pendiente: null })
	void guardaPendiente(null)
}
