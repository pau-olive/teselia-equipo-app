// dates in Spain's time (Europe/Madrid) without depending on Intl time zone support on the device:
// EU rule, summer time (UTC+2) from the last Sunday of March 01:00 UTC to the last Sunday of October 01:00 UTC

const MINUTO = 60_000
const DIA = 86_400_000

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] as const
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] as const
const MESES = [
	'enero',
	'febrero',
	'marzo',
	'abril',
	'mayo',
	'junio',
	'julio',
	'agosto',
	'septiembre',
	'octubre',
	'noviembre',
	'diciembre',
] as const

// UTC ms of the last Sunday of a month at 01:00 UTC
const ultimoDomingo = (anio: number, mes: number): number => {
	const ultimo = new Date(Date.UTC(anio, mes + 1, 0, 1))
	return ultimo.getTime() - ultimo.getUTCDay() * DIA
}

const desfaseMadridMin = (ms: number): number => {
	const anio = new Date(ms).getUTCFullYear()
	return ms >= ultimoDomingo(anio, 2) && ms < ultimoDomingo(anio, 9) ? 120 : 60
}

// a Date whose getUTC* fields read as the wall clock in Madrid
const relojMadrid = (ms: number): Date => new Date(ms + desfaseMadridMin(ms) * MINUTO)

const dos = (n: number): string => String(n).padStart(2, '0')

const aClave = (d: Date): string =>
	`${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`

// «YYYY-MM-DD» as a UTC-midnight date (only for calendar arithmetic, never shown as an instant)
const deClave = (clave: string): Date => {
	const [a, m, d] = clave.split('-').map(Number)
	return new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1, d ?? 1))
}

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/

/** today in Madrid as YYYY-MM-DD */
export const hoyMadrid = (): string => aClave(relojMadrid(Date.now()))

export const sumarDias = (clave: string, n: number): string =>
	aClave(new Date(deClave(clave).getTime() + n * DIA))

export const diasEntre = (desde: string, hasta: string): number =>
	Math.round((deClave(hasta).getTime() - deClave(desde).getTime()) / DIA)

/** Monday of the week that contains the day */
export const lunesDe = (clave: string): string => {
	const dia = deClave(clave).getUTCDay()
	return sumarDias(clave, dia === 0 ? -6 : 1 - dia)
}

export const diaDelMes = (clave: string): number => deClave(clave).getUTCDate()

export const diaCorto = (clave: string): string => DIAS_CORTOS[deClave(clave).getUTCDay()] ?? ''

/** «noviembre de 2026» */
export const mesYAnio = (clave: string): string => {
	const d = deClave(clave)
	return `${MESES[d.getUTCMonth()] ?? ''} de ${d.getUTCFullYear()}`
}

/** «Hoy», «Mañana», «Ayer» or «Viernes» + «6 de noviembre» */
export const nombreDelDia = (clave: string, hoy: string): { principal: string; fecha: string } => {
	const d = deClave(clave)
	const semana = DIAS_SEMANA[d.getUTCDay()] ?? ''
	const fecha = `${semana} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()] ?? ''}`
	const diferencia = diasEntre(hoy, clave)
	const relativo =
		diferencia === 0 ? 'Hoy' : diferencia === 1 ? 'Mañana' : diferencia === -1 ? 'Ayer' : null
	if (relativo !== null) return { principal: relativo, fecha }
	return { principal: semana.charAt(0).toUpperCase() + semana.slice(1), fecha: fecha.slice(semana.length + 1) }
}

/** Madrid day (YYYY-MM-DD) of an ISO value; a bare date is that day as is */
export const diaDe = (iso: string): string | null => {
	if (SOLO_FECHA.test(iso)) return iso
	const ms = Date.parse(iso)
	return Number.isNaN(ms) ? null : aClave(relojMadrid(ms))
}

/** «09:30» in Madrid, or null for a bare date */
export const horaDe = (iso: string): string | null => {
	if (SOLO_FECHA.test(iso)) return null
	const ms = Date.parse(iso)
	if (Number.isNaN(ms)) return null
	const d = relojMadrid(ms)
	return `${dos(d.getUTCHours())}:${dos(d.getUTCMinutes())}`
}
