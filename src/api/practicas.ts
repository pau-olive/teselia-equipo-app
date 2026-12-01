import { ApiError, peticion } from '@/api/cliente'

// prácticas: the web's /app/horario for the practicante (see backend-web src/app/api/movil/practicas)

export type HorarioPracticas = {
	// practicum window («YYYY-MM-DD») or daily hours («09:00»), depending on what the backend sends
	inicio: string | null
	fin: string | null
	descripcion: string | null
	horasSemana: number | null
}

export type ProgresoPracticas = {
	objetivo: number
	hechas: number
	validadas: number
	pendientes: number
	perdidas: number
	porcentaje: number
	finPrevisto: string | null
}

export type HoyPracticas = {
	fecha: string
	previstas: number
	apuntadas: number
	validado: boolean
}

export type AusenciaPracticas = { justificada: boolean; nota: string | null }

export type DiaPracticas = {
	fecha: string
	previstas: number
	apuntadas: number
	validado: boolean
	ausencia: AusenciaPracticas | null
}

export type Practicas = {
	esPracticante: boolean
	horario: HorarioPracticas | null
	progreso: ProgresoPracticas | null
	hoy: HoyPracticas | null
	semana: DiaPracticas[]
}

// equipo (only for whoever manages the horarios). the shape is read loosely on purpose:
// the endpoint is built in parallel and may send a few more or differently named fields.
export type DiaPendiente = { fecha: string; horas: number }

export type PracticanteEquipo = {
	userId: string
	nombre: string
	email: string | null
	porcentaje: number | null
	hechas: number | null
	objetivo: number | null
	pendientes: DiaPendiente[]
}

export const getPracticas = (): Promise<Practicas> => peticion('GET', '/api/movil/practicas')

export const apuntarHoras = (cuerpo: {
	fecha: string
	horas: number
	nota?: string
}): Promise<{ ok: true }> => peticion('POST', '/api/movil/practicas/horas', { cuerpo })

export const avisarAusencia = (cuerpo: { fecha: string; nota: string }): Promise<{ ok: true }> =>
	peticion('POST', '/api/movil/practicas/ausencias', { cuerpo })

export const validarDias = (cuerpo: { userId: string; fechas: string[] }): Promise<{ ok: true }> =>
	peticion('POST', '/api/movil/practicas/validar', { cuerpo })

type Crudo = Record<string, unknown>

const texto = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)
const numero = (v: unknown): number | null => {
	const n = typeof v === 'string' ? Number(v) : v
	return typeof n === 'number' && Number.isFinite(n) ? n : null
}

const dePendiente = (v: unknown): DiaPendiente | null => {
	if (typeof v === 'string') return { fecha: v, horas: 0 }
	if (v === null || typeof v !== 'object') return null
	const d = v as Crudo
	const fecha = texto(d.fecha)
	if (fecha === null) return null
	return { fecha, horas: numero(d.horas) ?? numero(d.apuntadas) ?? 0 }
}

const dePracticante = (v: unknown): PracticanteEquipo | null => {
	if (v === null || typeof v !== 'object') return null
	const p = v as Crudo
	const userId = texto(p.userId) ?? texto(p.id)
	if (userId === null) return null
	const progreso = (p.progreso ?? {}) as Crudo
	const crudos = p.pendientes ?? p.diasPendientes ?? []
	const pendientes = (Array.isArray(crudos) ? crudos : [])
		.map(dePendiente)
		.filter((d): d is DiaPendiente => d !== null)
		.sort((a, b) => a.fecha.localeCompare(b.fecha))
	return {
		userId,
		nombre: texto(p.nombre) ?? texto(p.email) ?? 'Sin nombre',
		email: texto(p.email),
		porcentaje: numero(p.porcentaje) ?? numero(progreso.porcentaje),
		hechas: numero(p.hechas) ?? numero(progreso.hechas),
		objetivo: numero(p.objetivo) ?? numero(progreso.objetivo),
		pendientes,
	}
}

// null when the user does not manage horarios (403 / 404): the app hides the section
export const getEquipoPracticas = async (): Promise<PracticanteEquipo[] | null> => {
	try {
		const res = await peticion<Crudo | unknown[]>('GET', '/api/movil/practicas/equipo')
		const lista = Array.isArray(res) ? res : (res.items ?? res.practicantes ?? [])
		return (Array.isArray(lista) ? lista : [])
			.map(dePracticante)
			.filter((p): p is PracticanteEquipo => p !== null)
	} catch (e) {
		if (e instanceof ApiError && (e.status === 403 || e.status === 404)) return null
		throw e
	}
}
