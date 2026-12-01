const mismoDia = (a: Date, b: Date) => a.toDateString() === b.toDateString()

const ayerDe = (hoy: Date): Date => {
	const ayer = new Date(hoy)
	ayer.setDate(hoy.getDate() - 1)
	return ayer
}

// «10:32»
export const horaCorta = (iso: string): string => {
	const fecha = new Date(iso)
	if (Number.isNaN(fecha.getTime())) return ''
	return fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}

// separador de día del chat: «Hoy», «Ayer», «5 nov» (con año si no es este)
export const diaCorto = (iso: string): string => {
	const fecha = new Date(iso)
	if (Number.isNaN(fecha.getTime())) return ''
	const hoy = new Date()
	if (mismoDia(fecha, hoy)) return 'Hoy'
	if (mismoDia(fecha, ayerDe(hoy))) return 'Ayer'
	const texto = fecha.toLocaleDateString('es-ES', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		...(fecha.getFullYear() === hoy.getFullYear() ? {} : { year: 'numeric' }),
	})
	return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// clave para saber si dos mensajes son del mismo día
export const claveDia = (iso: string): string => {
	const fecha = new Date(iso)
	return Number.isNaN(fecha.getTime()) ? '' : fecha.toDateString()
}

// short spanish date for soporte: «10:32» today, «ayer 10:32», otherwise «5 nov 10:32»
export const fechaCorta = (iso: string): string => {
	const fecha = new Date(iso)
	if (Number.isNaN(fecha.getTime())) return ''
	const hora = horaCorta(iso)
	const hoy = new Date()
	if (mismoDia(fecha, hoy)) return hora
	if (mismoDia(fecha, ayerDe(hoy))) return `ayer ${hora}`
	const dia = fecha.toLocaleDateString('es-ES', {
		day: 'numeric',
		month: 'short',
		...(fecha.getFullYear() === hoy.getFullYear() ? {} : { year: 'numeric' }),
	})
	return `${dia} ${hora}`
}
