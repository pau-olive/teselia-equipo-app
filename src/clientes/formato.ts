import { Alert, Linking } from 'react-native'

const HORA: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }

const mismoDia = (a: Date, b: Date): boolean =>
	a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

// «hoy 10:30», «ayer 18:05», «5 nov 2026»
export const fechaCorta = (iso: string | null): string => {
	if (iso === null) return ''
	const fecha = new Date(iso)
	if (Number.isNaN(fecha.getTime())) return ''
	const hoy = new Date()
	const ayer = new Date(hoy)
	ayer.setDate(hoy.getDate() - 1)
	if (mismoDia(fecha, hoy)) return `hoy ${fecha.toLocaleTimeString('es-ES', HORA)}`
	if (mismoDia(fecha, ayer)) return `ayer ${fecha.toLocaleTimeString('es-ES', HORA)}`
	return fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

// «fase_8_contrato» → «Fase 8 contrato»; los textos ya bonitos se dejan igual
export const textoLegible = (valor: string | null): string | null => {
	if (valor === null || valor.trim() === '') return null
	if (!valor.includes('_')) return valor
	const limpio = valor.replace(/_/g, ' ').trim()
	return limpio.charAt(0).toUpperCase() + limpio.slice(1)
}

// wa.me quiere el número en formato internacional, solo dígitos. los móviles españoles
// de 9 cifras sin prefijo se completan con 34.
export const numeroWhatsApp = (telefono: string | null): string | null => {
	if (telefono === null) return null
	let digitos = telefono.replace(/\D/g, '')
	if (digitos.startsWith('00')) digitos = digitos.slice(2)
	if (digitos.length === 9 && /^[6789]/.test(digitos)) digitos = `34${digitos}`
	return digitos.length >= 8 ? digitos : null
}

export const abrir = (url: string, siFalla: string): void => {
	Linking.openURL(url).catch(() => Alert.alert('No se ha podido abrir', siFalla))
}
