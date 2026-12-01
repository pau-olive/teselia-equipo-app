import { peticion } from '@/api/cliente'

import type { Fecha, Id } from '@/api/tipos'

// Ocupas (en la web /app/ocupas, backend-web src/components/ocupas y src/components/rutas).
// Dos cosas distintas, como en la web:
// - FASE = del OCUPA (persona registrada en Gestión): visitado → papel_entregado →
//   contacto_externo → contacto_ocupa → visitado_dentro.
// - MARCAS = del ACTIVO (las bolitas de la Ruta): ocupa_visitado, papel_entregado,
//   contacto_externo, contacto_ocupa, visitado_dentro, cada una con su fecha.
// Backend: backend-web src/app/api/movil/ocupas/**. La app tolera campos de más o de menos.

export type ActivoDeOcupa = {
	id: Id
	titulo: string
	direccion: string | null
	ciudad: string | null
	fotoUrl: string | null
}

export type FaseResumen = { valor: string; etiqueta: string; color: string | null; total: number }

export type MarcaActivo = { estado: string; marcadoAt: Fecha | null }

export type OcupaResumen = {
	id: Id
	nombre: string | null
	telefono: string | null
	email: string | null
	fase: string | null
	faseEtiqueta: string | null
	faseColor: string | null
	// desde cuándo está en esa fase («Desde 12/09/2026»)
	faseAt: Fecha | null
	activo: ActivoDeOcupa | null
	ultimaActividad: Fecha | null
	createdAt: Fecha | null
}

export type CambioFase = { fase: string; etiqueta: string | null; fecha: Fecha | null }

export type OcupaDetalle = OcupaResumen & {
	numOcupantes: number | null
	notas: string | null
	marcasActivo: MarcaActivo[]
	// null = el servidor no lo manda (se oculta la sección)
	historial: CambioFase[] | null
}

export type ListaOcupas = { items: OcupaResumen[]; total: number; fases: FaseResumen[] }

export type Parada = {
	orden: number
	activoId: Id
	titulo: string
	direccion: string | null
	ciudad: string | null
	lat: number | null
	lng: number | null
	fotoUrl: string | null
	marcas: MarcaActivo[]
	fase: string | null
}

export type RutaDelDia = {
	ruta: {
		id: Id
		nombre: string
		fecha: string | null
		modo: string | null
		estado: string | null
		distanciaM: number | null
		duracionS: number | null
	} | null
	paradas: Parada[]
}

export type DatosOcupa = {
	nombre: string
	telefono: string
	email: string
	numOcupantes: number | null
	notas: string
}

type Crudo = Record<string, unknown>

const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null)
const numero = (v: unknown): number | null => {
	if (typeof v === 'number' && Number.isFinite(v)) return v
	if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v)
	return null
}
const objeto = (v: unknown): Crudo | null => (typeof v === 'object' && v !== null ? (v as Crudo) : null)
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

const activoDe = (v: unknown): ActivoDeOcupa | null => {
	const a = objeto(v)
	const id = a === null ? null : (texto(a.id) ?? (typeof a.id === 'number' ? String(a.id) : null))
	if (a === null || id === null) return null
	return {
		id,
		titulo: texto(a.titulo) ?? '',
		direccion: texto(a.direccion),
		ciudad: texto(a.ciudad) ?? texto(a.municipio),
		fotoUrl: texto(a.fotoUrl) ?? texto(a.imageUrl),
	}
}

// marcas como ['ocupa_visitado'] o [{ estado, marcadoAt }] (la web las manda con fecha)
export const marcasDe = (v: unknown): MarcaActivo[] =>
	lista(v)
		.map((m): MarcaActivo | null => {
			if (typeof m === 'string') return { estado: m, marcadoAt: null }
			const o = objeto(m)
			const estado = o === null ? null : (texto(o.estado) ?? texto(o.marca))
			return o === null || estado === null
				? null
				: { estado, marcadoAt: texto(o.marcadoAt) ?? texto(o.fecha) ?? texto(o.createdAt) }
		})
		.filter((m): m is MarcaActivo => m !== null)

const resumenDe = (v: unknown): OcupaResumen => {
	const o = objeto(v) ?? {}
	return {
		id: texto(o.id) ?? String(o.id ?? ''),
		// el servidor pone «Ocupa sin nombre» en la lista: la app nombra al ocupa por su activo, como la web
		nombre: texto(o.nombre) === 'Ocupa sin nombre' ? null : texto(o.nombre),
		telefono: texto(o.telefono),
		email: texto(o.email),
		fase: texto(o.fase),
		faseEtiqueta: texto(o.faseEtiqueta),
		faseColor: texto(o.faseColor),
		faseAt: texto(o.faseAt) ?? texto(o.faseDesde) ?? texto(o.ultimaActividad),
		activo: activoDe(o.activo),
		ultimaActividad: texto(o.ultimaActividad),
		createdAt: texto(o.createdAt) ?? texto(o.registradoEl) ?? texto(o.creadoEl),
	}
}

const detalleDe = (v: unknown): OcupaDetalle => {
	const o = objeto(v) ?? {}
	// el servidor puede envolverlo en { ocupa }
	const base = objeto(o.ocupa) ?? o
	const historialCrudo = base.historial ?? o.historial
	return {
		...resumenDe(base),
		numOcupantes: numero(base.numOcupantes),
		notas: texto(base.notas),
		marcasActivo: marcasDe(base.marcasActivo ?? base.marcas ?? objeto(base.activo)?.marcas),
		historial: Array.isArray(historialCrudo)
			? historialCrudo
					.map(h => {
						const c = objeto(h)
						const fase = c === null ? null : texto(c.fase)
						return c === null || fase === null
							? null
							: {
									fase,
									etiqueta: texto(c.faseEtiqueta) ?? texto(c.etiqueta),
									fecha: texto(c.changedAt) ?? texto(c.fecha) ?? texto(c.createdAt),
								}
					})
					.filter((h): h is CambioFase => h !== null)
			: null,
	}
}

export const getOcupas = async (p: {
	q?: string
	fase?: string | null
	limit?: number
	offset?: number
}): Promise<ListaOcupas> => {
	const res = objeto(
		await peticion<unknown>('GET', '/api/movil/ocupas', {
			query: { q: p.q, fase: p.fase ?? undefined, limit: p.limit, offset: p.offset },
		}),
	) ?? {}
	return {
		items: lista(res.items).map(resumenDe),
		total: numero(res.total) ?? 0,
		fases: lista(res.fases)
			.map(f => {
				const o = objeto(f)
				const valor = o === null ? null : texto(o.valor)
				return o === null || valor === null
					? null
					: { valor, etiqueta: texto(o.etiqueta) ?? valor, color: texto(o.color), total: numero(o.total) ?? 0 }
			})
			.filter((f): f is FaseResumen => f !== null),
	}
}

const ruta = (id: Id): string => `/api/movil/ocupas/${encodeURIComponent(id)}`

export const getOcupa = async (id: Id): Promise<OcupaDetalle> => detalleDe(await peticion<unknown>('GET', ruta(id)))

// cambia la fase, los datos del ocupa o le asigna activo; devuelve el ocupa si el servidor lo manda
export const actualizarOcupa = async (
	id: Id,
	cambios: Partial<DatosOcupa> & { fase?: string; activoId?: Id },
): Promise<OcupaDetalle | null> => {
	const res = objeto(await peticion<unknown>('PATCH', ruta(id), { cuerpo: cambios }))
	return res !== null && (texto(res.id) !== null || objeto(res.ocupa) !== null) ? detalleDe(res) : null
}

export const borrarOcupa = (id: Id): Promise<unknown> => peticion('DELETE', ruta(id))

export const registrarOcupa = async (
	datos: DatosOcupa & { fase: string; activoId: Id | null },
): Promise<{ id: Id | null }> => {
	const res = objeto(await peticion<unknown>('POST', '/api/movil/ocupas', { cuerpo: datos })) ?? {}
	return { id: texto(res.id) ?? texto(objeto(res.ocupa)?.id) }
}

// la ruta que reabre la web: la última que abrió la app (?id=) si sigue siendo suya; si no, la de hoy
export const getRutaOcupas = async (id: Id | null): Promise<RutaDelDia> => {
	const res = objeto(await peticion<unknown>('GET', '/api/movil/ocupas/ruta', { query: { id } })) ?? {}
	const r = objeto(res.ruta)
	return {
		ruta:
			r === null
				? null
				: {
						id: texto(r.id) ?? String(r.id ?? ''),
						nombre: texto(r.nombre) ?? 'Ruta',
						fecha: texto(r.fecha),
						modo: texto(r.modo),
						estado: texto(r.estado),
						distanciaM: numero(r.distanciaM),
						duracionS: numero(r.duracionS),
					},
		paradas: lista(res.paradas)
			.map((p, i): Parada | null => {
				const o = objeto(p)
				const activoId = o === null ? null : (texto(o.activoId) ?? texto(o.assetId))
				if (o === null || activoId === null) return null
				return {
					orden: numero(o.orden) ?? i + 1,
					activoId,
					titulo: texto(o.titulo) ?? '',
					direccion: texto(o.direccion),
					ciudad: texto(o.ciudad) ?? texto(o.municipio),
					lat: numero(o.lat),
					lng: numero(o.lng),
					fotoUrl: texto(o.fotoUrl) ?? texto(o.imageUrl),
					marcas: marcasDe(o.marcas),
					fase: texto(o.fase),
				}
			})
			.filter((p): p is Parada => p !== null)
			.sort((a, b) => a.orden - b.orden),
	}
}

// marca o desmarca un estado del activo (como marcarOcupaEstado de la web); devuelve sus marcas
// nuevas si el servidor las manda
export const marcarEstadoActivo = async (
	activoId: Id,
	marca: string,
	marcado: boolean,
): Promise<MarcaActivo[] | null> => {
	const res = await peticion<unknown>('POST', '/api/movil/ocupas/marcas', {
		cuerpo: { activoId, marca, marcado },
	})
	if (Array.isArray(res)) return marcasDe(res)
	const o = objeto(res)
	return o !== null && Array.isArray(o.marcas) ? marcasDe(o.marcas) : null
}
