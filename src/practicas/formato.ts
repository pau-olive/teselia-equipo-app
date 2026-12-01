import { diaDe, hoyMadrid, nombreDelDia } from '@/calendario/fechas'

import type { HorarioPracticas } from '@/api/practicas'

export { hoyMadrid, sumarDias } from '@/calendario/fechas'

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

const SOLO_HORA = /^(\d{1,2}):(\d{2})/

// «7,5» (spanish decimal comma, at most 2 decimals)
export const numeroEs = (n: number): string =>
	(Math.round(n * 100) / 100).toString().replace('.', ',')

// «7,5 h»
export const horasEs = (n: number): string => `${numeroEs(n)} h`

// «6 de noviembre de 2026» (Spain's calendar day of any ISO / «YYYY-MM-DD»)
export const fechaLarga = (iso: string): string => {
	const dia = diaDe(iso)
	if (dia === null) return iso
	const [a, m, d] = dia.split('-').map(Number)
	return `${d ?? ''} de ${MESES[(m ?? 1) - 1] ?? ''} de ${a ?? ''}`
}

// «Hoy · viernes 6 de noviembre» / «Lunes · 2 de noviembre»
export const nombreDia = (iso: string): { principal: string; fecha: string } => {
	const dia = diaDe(iso) ?? iso
	return nombreDelDia(dia, hoyMadrid())
}

export const etiquetaDia = (iso: string): string => {
	const { principal, fecha } = nombreDia(iso)
	return `${principal}, ${fecha}`
}

// one line describing the practicum: the backend text, or built from inicio / fin
export const textoHorario = (horario: HorarioPracticas): string | null => {
	const partes: string[] = []
	if (horario.descripcion !== null && horario.descripcion !== '') partes.push(horario.descripcion)
	const { inicio, fin } = horario
	if (inicio !== null && fin !== null) {
		const hi = SOLO_HORA.exec(inicio)
		const hf = SOLO_HORA.exec(fin)
		if (hi !== null && hf !== null) {
			partes.push(`De ${hi[1]?.padStart(2, '0')}:${hi[2]} a ${hf[1]?.padStart(2, '0')}:${hf[2]}`)
		} else {
			partes.push(`Del ${fechaLarga(inicio)} al ${fechaLarga(fin)}`)
		}
	}
	if (horario.horasSemana !== null && horario.horasSemana > 0) {
		partes.push(`${horasEs(horario.horasSemana)} a la semana`)
	}
	return partes.length === 0 ? null : partes.join(' · ')
}

// +/- in steps of 0,5 h, between 0 and 24
export const PASO_HORAS = 0.5
export const ajustarHoras = (n: number): number =>
	Math.min(24, Math.max(0, Math.round(n / PASO_HORAS) * PASO_HORAS))
