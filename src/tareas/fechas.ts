// `vence` comes as "YYYY-MM-DD" (whole day) or a full iso with hour (Madrid wall-clock)
const SOLO_DIA = /^(\d{4})-(\d{2})-(\d{2})$/

export const esSoloDia = (vence: string): boolean => SOLO_DIA.test(vence)

export const aFecha = (vence: string): Date | null => {
	const dia = SOLO_DIA.exec(vence)
	const fecha = dia
		? new Date(Number(dia[1]), Number(dia[2]) - 1, Number(dia[3]))
		: new Date(vence)
	return Number.isNaN(fecha.getTime()) ? null : fecha
}

const dos = (n: number): string => String(n).padStart(2, '0')

// local calendar day of the picker → "YYYY-MM-DD"
export const aDia = (fecha: Date): string =>
	`${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`

const inicioDelDia = (fecha: Date): number =>
	new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime()

// a whole-day task is overdue from the next day on; one with an hour, from that hour
export const estaVencida = (vence: string | null, ahora = new Date()): boolean => {
	if (vence === null) return false
	const fecha = aFecha(vence)
	if (fecha === null) return false
	return esSoloDia(vence)
		? inicioDelDia(fecha) < inicioDelDia(ahora)
		: fecha.getTime() < ahora.getTime()
}

const nombreDelDia = (fecha: Date): string => {
	const dias = Math.round((inicioDelDia(fecha) - inicioDelDia(new Date())) / 86_400_000)
	if (dias === 0) return 'Hoy'
	if (dias === 1) return 'Mañana'
	if (dias === -1) return 'Ayer'
	const texto = fecha.toLocaleDateString('es-ES', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: fecha.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
	})
	return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export const textoVence = (vence: string): string => {
	const fecha = aFecha(vence)
	if (fecha === null) return vence
	if (esSoloDia(vence)) return nombreDelDia(fecha)
	const hora = `${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`
	return `${nombreDelDia(fecha)}, ${hora}`
}

// new day picked for a task: keep its hour if it had one, otherwise a whole-day date
export const nuevoVence = (dia: Date, anterior: string | null): string => {
	const previa = anterior === null || esSoloDia(anterior) ? null : aFecha(anterior)
	if (previa === null) return aDia(dia)
	const conHora = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate())
	conHora.setHours(previa.getHours(), previa.getMinutes(), 0, 0)
	return conHora.toISOString()
}

// list groups of the «Pendientes» tab (overdue tasks go first, inside «Hoy»)
export type Grupo = 'hoy' | 'semana' | 'despues' | 'sinFecha'

export const TITULO_GRUPO: Record<Grupo, string> = {
	hoy: 'Hoy',
	semana: 'Esta semana',
	despues: 'Más adelante',
	sinFecha: 'Sin fecha',
}

const ORDEN_GRUPO: Record<Grupo, number> = { hoy: 0, semana: 1, despues: 2, sinFecha: 3 }

// week from monday to sunday, as in Spain
const finDeSemana = (ahora: Date): number => {
	const hastaDomingo = (7 - ahora.getDay()) % 7
	return inicioDelDia(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + hastaDomingo))
}

export const grupoDe = (vence: string | null, ahora = new Date()): Grupo => {
	const fecha = vence === null ? null : aFecha(vence)
	if (fecha === null) return 'sinFecha'
	const dia = inicioDelDia(fecha)
	if (dia <= inicioDelDia(ahora)) return 'hoy'
	if (dia <= finDeSemana(ahora)) return 'semana'
	return 'despues'
}

// true when the task is due today (not overdue): shown with the «aviso» tone
export const venceHoy = (vence: string | null, ahora = new Date()): boolean => {
	const fecha = vence === null ? null : aFecha(vence)
	return fecha !== null && inicioDelDia(fecha) === inicioDelDia(ahora) && !estaVencida(vence, ahora)
}

// stable order for the grouped list: group, then due date (no date keeps the server order)
export const ordenarPorGrupo = <T extends { vence: string | null }>(tareas: T[], ahora = new Date()): T[] =>
	tareas
		.map((tarea, indice) => ({
			tarea,
			indice,
			grupo: ORDEN_GRUPO[grupoDe(tarea.vence, ahora)],
			cuando: tarea.vence === null ? 0 : (aFecha(tarea.vence)?.getTime() ?? 0),
		}))
		.sort((a, b) => a.grupo - b.grupo || a.cuando - b.cuando || a.indice - b.indice)
		.map(x => x.tarea)
