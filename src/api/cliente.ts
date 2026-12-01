import { ENTORNO } from '@/config/entorno'
import { ErrorDemo, responderDemo } from '@/demo/servidor'
import { supabase } from '@/lib/supabase'

import type { Session } from '@supabase/supabase-js'

export class ApiError extends Error {
	readonly status: number

	constructor(status: number, mensaje: string) {
		super(mensaje)
		this.name = 'ApiError'
		this.status = status
	}
}

type Metodo = 'GET' | 'POST' | 'PATCH' | 'DELETE'
type ValorQuery = string | number | boolean | null | undefined

const MENSAJES: Record<number, string> = {
	401: 'Tu sesión ha caducado. Vuelve a entrar.',
	403: 'No tienes permiso para ver esto.',
	404: 'No se ha encontrado.',
}

// same encoding as @supabase/ssr: "base64-" + base64url(utf-8 json), no padding
const base64url = (texto: string): string => {
	const bytes = new TextEncoder().encode(texto)
	let binario = ''
	for (let i = 0; i < bytes.length; i++) binario += String.fromCharCode(bytes[i] ?? 0)
	return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// the web server reads the session from this cookie (tokenDeCookies in backend-web)
// android's cookie jar overwrites the Cookie header with the load balancer's cookie (teselia_lb),
// so the session also travels in X-Teselia-Sesion and the server rebuilds the cookie from it
const cabecerasDeSesion = (sesion: Session): Record<string, string> => {
	const valor = `base64-${base64url(JSON.stringify(sesion))}`
	return {
		'X-Teselia-Sesion': valor,
		Cookie: `${ENTORNO.COOKIE_SESION}=${valor}`,
		Authorization: `Bearer ${sesion.access_token}`,
	}
}

const construyeUrl = (ruta: string, query?: Record<string, ValorQuery>): string => {
	const partes: string[] = []
	for (const [clave, valor] of Object.entries(query ?? {})) {
		if (valor === undefined || valor === null || valor === '' || valor === false) continue
		const texto = valor === true ? '1' : String(valor)
		partes.push(`${encodeURIComponent(clave)}=${encodeURIComponent(texto)}`)
	}
	return `${ENTORNO.API_URL}${ruta}${partes.length > 0 ? `?${partes.join('&')}` : ''}`
}

const leeError = async (respuesta: Response): Promise<string> => {
	try {
		const cuerpo = (await respuesta.json()) as { error?: unknown }
		if (typeof cuerpo.error === 'string' && cuerpo.error !== '') return cuerpo.error
	} catch {
		// body was not json: fall back to the generic message
	}
	return MENSAJES[respuesta.status] ?? 'Algo ha fallado. Inténtalo de nuevo.'
}

const lanza = async (
	metodo: Metodo,
	url: string,
	sesion: Session,
	cuerpo: unknown,
): Promise<Response> => {
	const control = new AbortController()
	const temporizador = setTimeout(() => control.abort(), ENTORNO.TIMEOUT_MS)
	try {
		return await fetch(url, {
			method: metodo,
			headers: {
				Accept: 'application/json',
				...(cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }),
				...cabecerasDeSesion(sesion),
			},
			body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
			signal: control.signal,
			// no cookie jar: the session goes in our own headers
			credentials: 'omit',
		})
	} catch (error) {
		const abortado = error instanceof Error && error.name === 'AbortError'
		throw new ApiError(
			0,
			abortado
				? 'El servidor tarda demasiado. Inténtalo de nuevo.'
				: 'Sin conexión. Revisa internet e inténtalo de nuevo.',
		)
	} finally {
		clearTimeout(temporizador)
	}
}

export type OpcionesPeticion = {
	query?: Record<string, ValorQuery>
	cuerpo?: unknown
}

// single entry point for every /api/movil call: adds the session, retries once after a 401 refresh
export const peticion = async <T>(
	metodo: Metodo,
	ruta: string,
	opciones: OpcionesPeticion = {},
): Promise<T> => {
	if (ENTORNO.DEMO) {
		try {
			return (await responderDemo(metodo, ruta, opciones.query, opciones.cuerpo)) as T
		} catch (error) {
			if (error instanceof ErrorDemo) throw new ApiError(error.status, error.message)
			throw error
		}
	}

	const { data } = await supabase.auth.getSession()
	if (data.session === null) throw new ApiError(401, MENSAJES[401] ?? '')

	const url = construyeUrl(ruta, opciones.query)
	let respuesta = await lanza(metodo, url, data.session, opciones.cuerpo)

	if (respuesta.status === 401) {
		const refresco = await supabase.auth.refreshSession()
		if (refresco.data.session !== null) {
			respuesta = await lanza(metodo, url, refresco.data.session, opciones.cuerpo)
		}
	}

	if (!respuesta.ok) throw new ApiError(respuesta.status, await leeError(respuesta))
	return (await respuesta.json()) as T
}
