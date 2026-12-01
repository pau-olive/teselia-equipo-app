import { peticion } from '@/api/cliente'

import type { Lista } from '@/api/tipos'

// investigación del activo en el sitio (visita, estado, ocupación, fotos, agenda).
// En la web es el panel de investigación de la ficha (backend-web
// src/components/assets/asset-investigation-panel.tsx, tabla asset_investigations).
// Backend: backend-web src/app/api/movil/investigacion/** (forma genérica: la app pinta
// los campos que mande el servidor, así se pueden añadir sin publicar otra versión).

export type EstadoListaInvestigacion = 'pendientes' | 'hechas'

export type InvestigacionResumen = {
	activoId: string
	titulo: string
	direccion: string | null
	ciudad: string | null
	fotoUrl: string | null
	programadaPara: string | null
	estado: string
	asignadoA: { id: string; nombre: string } | string | null
}

export type TipoCampo = 'texto' | 'textoLargo' | 'sino' | 'opcion' | 'numero' | 'fecha' | 'fechaHora'

export type ValorCampo = string | number | boolean | null

export type OpcionCampo = { valor: string; etiqueta: string }

export type CampoInvestigacion = {
	clave: string
	etiqueta: string
	tipo: TipoCampo
	opciones?: OpcionCampo[]
	valor: ValorCampo
	grupo: string
}

export type FotoInvestigacion = { id: string; url: string; nota: string | null }

export type AgendaInvestigacion = {
	programadaPara: string | null
	[clave: string]: unknown
}

export type InvestigacionDetalle = {
	campos: CampoInvestigacion[]
	fotos: FotoInvestigacion[]
	agenda: AgendaInvestigacion
	hecha: boolean
	// el servidor manda la cabecera dentro de `activo`; se aplana en getInvestigacion
	activo?: { titulo?: string | null; direccion?: string | null; ciudad?: string | null }
	titulo?: string | null
	direccion?: string | null
	ciudad?: string | null
}

const ruta = (activoId: string): string => `/api/movil/investigacion/${encodeURIComponent(activoId)}`

export const getInvestigaciones = (p: {
	estado: EstadoListaInvestigacion
	limit?: number
	offset?: number
	q?: string
}): Promise<Lista<InvestigacionResumen>> =>
	peticion('GET', '/api/movil/investigacion', {
		query: { estado: p.estado, limit: p.limit, offset: p.offset, q: p.q },
	})

export const getInvestigacion = async (activoId: string): Promise<InvestigacionDetalle> => {
	const res = await peticion<Partial<InvestigacionDetalle>>('GET', ruta(activoId))
	// el servidor llama «siNo» al sí/no; la app lo pinta como «sino»
	const campos = (Array.isArray(res.campos) ? res.campos : []).map(c =>
		(c.tipo as string) === 'siNo' ? { ...c, tipo: 'sino' as const } : c,
	)
	return {
		...res,
		titulo: res.titulo ?? res.activo?.titulo ?? null,
		direccion: res.direccion ?? res.activo?.direccion ?? null,
		ciudad: res.ciudad ?? res.activo?.ciudad ?? null,
		campos,
		fotos: Array.isArray(res.fotos) ? res.fotos : [],
		agenda: res.agenda ?? { programadaPara: null },
		hecha: res.hecha === true,
	}
}

export const guardarInvestigacion = (
	activoId: string,
	valores: Record<string, ValorCampo>,
): Promise<{ ok: true }> => peticion('PATCH', ruta(activoId), { cuerpo: { valores } })

export const pedirSubidaFoto = (
	activoId: string,
	cuerpo: { nombre: string; contentType: string; tamano: number },
): Promise<{ uploadUrl: string; path: string }> =>
	peticion('POST', `${ruta(activoId)}/fotos`, { cuerpo })

// el servidor puede devolver la foto ya creada; si no, la app vuelve a pedir la lista
export const confirmarFoto = (
	activoId: string,
	cuerpo: { path: string; nombre: string; contentType: string; tamano: number },
): Promise<{ ok?: boolean; foto?: FotoInvestigacion } & Partial<FotoInvestigacion>> =>
	peticion('POST', `${ruta(activoId)}/fotos/lista`, { cuerpo })

export const terminarInvestigacion = (activoId: string): Promise<{ ok: true }> =>
	peticion('POST', `${ruta(activoId)}/terminar`)
