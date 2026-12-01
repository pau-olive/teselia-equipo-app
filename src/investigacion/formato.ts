import { Linking, Platform } from 'react-native'

import type { InvestigacionResumen, ValorCampo } from '@/api/investigacion'

// fechas sin Intl (misma salida en Hermes, iOS y Android)

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const dosCifras = (n: number): string => (n < 10 ? `0${n}` : String(n))

// «2026-11-09» se lee como día local (new Date() lo tomaría como UTC)
export const aFecha = (texto: string): Date | null => {
	const soloDia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto)
	if (soloDia !== null) {
		return new Date(Number(soloDia[1]), Number(soloDia[2]) - 1, Number(soloDia[3]))
	}
	const d = new Date(texto)
	return Number.isNaN(d.getTime()) ? null : d
}

export const aDiaIso = (d: Date): string =>
	`${d.getFullYear()}-${dosCifras(d.getMonth() + 1)}-${dosCifras(d.getDate())}`

const mismoDia = (a: Date, b: Date): boolean =>
	a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

const tieneHora = (texto: string): boolean => texto.includes('T') || texto.includes(' ')

// «Hoy, 10:30» · «Mañana» · «Lunes 17 nov, 9:00»
export const textoFecha = (texto: string | null): string | null => {
	if (texto === null) return null
	const d = aFecha(texto)
	if (d === null) return null
	const hoy = new Date()
	const manana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1)
	const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1)
	let dia: string
	if (mismoDia(d, hoy)) dia = 'Hoy'
	else if (mismoDia(d, manana)) dia = 'Mañana'
	else if (mismoDia(d, ayer)) dia = 'Ayer'
	else {
		const nombre = DIAS[d.getDay()] ?? ''
		const anio = d.getFullYear() === hoy.getFullYear() ? '' : ` ${d.getFullYear()}`
		dia = `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${d.getDate()} ${MESES[d.getMonth()] ?? ''}${anio}`
	}
	if (!tieneHora(texto)) return dia
	return `${dia}, ${d.getHours()}:${dosCifras(d.getMinutes())}`
}

export type Urgencia = 'hoy' | 'vencida' | 'futura' | 'sinFecha'

export const urgenciaDe = (programadaPara: string | null): Urgencia => {
	if (programadaPara === null) return 'sinFecha'
	const d = aFecha(programadaPara)
	if (d === null) return 'sinFecha'
	const hoy = new Date()
	if (mismoDia(d, hoy)) return 'hoy'
	const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
	return d < inicioHoy ? 'vencida' : 'futura'
}

// «Calle Mayor 3, Getafe»
export const direccionCompleta = (
	i: Pick<InvestigacionResumen, 'direccion' | 'ciudad'>,
): string | null => {
	const partes = [i.direccion, i.ciudad]
		.map(p => p?.trim() ?? '')
		.filter(p => p !== '')
	// la ciudad ya viene dentro de la dirección muchas veces
	if (partes.length === 2 && partes[0]?.toLowerCase().includes(partes[1]?.toLowerCase() ?? '')) {
		return partes[0] ?? null
	}
	return partes.length === 0 ? null : partes.join(', ')
}

// abre la app de mapas con la ruta hasta la dirección: Apple Maps en iPhone, Google Maps en Android
export const abrirComoLlegar = async (direccion: string): Promise<void> => {
	const destino = encodeURIComponent(direccion)
	const url =
		Platform.OS === 'ios'
			? `https://maps.apple.com/?daddr=${destino}&dirflg=d`
			: `https://www.google.com/maps/dir/?api=1&destination=${destino}`
	await Linking.openURL(url)
}

// ¿el campo tiene algo apuntado? (para el resumen «8 de 12 datos»)
export const estaRelleno = (valor: ValorCampo): boolean =>
	valor !== null && valor !== '' && !(typeof valor === 'number' && !Number.isFinite(valor))
