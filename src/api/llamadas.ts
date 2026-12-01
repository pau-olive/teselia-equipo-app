// llamadas con la sim del móvil (fase 2 del contrato de la API móvil)
import { peticion } from '@/api/cliente'
import { getDispositivoId } from '@/dispositivo/dispositivo'

import type { Fecha, Id } from '@/api/tipos'

export type PlataformaLlamada = 'android' | 'ios'

// lo que elige el comercial en la hoja al colgar: los MISMOS resultados que «Registrar llamada»
// de la ficha web (los textos y el orden llegan de GET /api/movil/llamadas, no se escriben aquí)
export type ResultadoLlamada = 'no_contesto' | 'contesto'

// respuestas del guion de la primera llamada (clave de la pregunta → valor de la opción)
export type RespuestasGuion = Record<string, string>

export type OpcionGuion = { valor: string; etiqueta: string }

export type PreguntaGuion = {
	clave: string
	paso: string | null
	pregunta: string
	ayuda: string | null
	opciones: OpcionGuion[]
}

// lo que pinta la hoja al colgar, tal cual lo tiene la web
export type OpcionesResultado = {
	titulo: string
	// «No contestó» le envía un WhatsApp…
	ayuda: string
	cancelar: string
	nota: { etiqueta: string; placeholder: string }
	asignarTarea: string
	resultados: { valor: ResultadoLlamada; etiqueta: string; enviaEnlace: boolean }[]
	guion: { titulo: string; intro: string; preguntas: PreguntaGuion[] }
}

// cómo fue el WhatsApp con el enlace para elegir hora («No contestó»)
export type EnlaceHorarios = {
	enviado: boolean
	aviso: string
	// wa.me con el mensaje escrito, si la ventana de 24 h de WhatsApp está cerrada
	whatsappUrl: string | null
}

export type LlamadaGuardada = { ok: true; id: Id; enlaceHorarios: EnlaceHorarios | null }

export type NuevaLlamada = {
	clienteId: Id
	telefono: string
	// cuando empezó a marcar
	inicio: Fecha
	fin: Fecha | null
	// android: desde que descuelga el teléfono (incluye los tonos); ios: desde que conecta (0 si no contestó)
	duracionSeg: number | null
	resultado: ResultadoLlamada | null
	plataforma: PlataformaLlamada
	// campos añadidos al mínimo del contrato
	nota?: string | null
	// solo cuenta con «Contestó», como en la web
	guion?: RespuestasGuion | null
	// 'portatil' cuando la pidió la web con «Llamar en el móvil»
	origen?: 'app' | 'portatil'
	solicitudId?: string | null
	// false si se marcó por el marcador (tel:) en vez de directo por la sim
	directa?: boolean
}

// aviso que manda la web del portátil por realtime broadcast (canal `llamar:<userId>`, evento `llamar`)
export type PeticionLlamarPortatil = {
	clienteId: Id
	telefono: string
	nombre: string
	solicitudId: string
}

// the broadcast only carries a signed token; the details come from redeeming it with our session
// dispositivoId: con varios móviles en la cuenta, el servidor responde 409 si la llamada es para otro
export const canjearLlamar = (token: string, dispositivoId?: string): Promise<PeticionLlamarPortatil> =>
	peticion<PeticionLlamarPortatil>('POST', '/api/movil/llamar/canjear', { cuerpo: { token, dispositivoId } })

export const getOpcionesResultado = (): Promise<OpcionesResultado> =>
	peticion<OpcionesResultado>('GET', '/api/movil/llamadas')

// con el id del móvil: la web enseña en Sistema › Dispositivos qué llamadas hizo cada uno
export const registrarLlamada = async (llamada: NuevaLlamada): Promise<LlamadaGuardada> => {
	const dispositivoId = await getDispositivoId().catch(() => null)
	return peticion<LlamadaGuardada>('POST', '/api/movil/llamadas', { cuerpo: { ...llamada, dispositivoId } })
}

// llave del dispositivo para el servicio nativo de Android (backend-web /api/movil/dispositivo/llave)
export const getLlaveDispositivo = (): Promise<{ uid: string; llave: string }> =>
	peticion('GET', '/api/movil/dispositivo/llave')
