// formatting helpers for the Activos section (no Intl dependency: same output on Hermes, iOS and Android)

export const conPuntos = (entero: number): string =>
	Math.round(entero)
		.toString()
		.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

// 1250000 → «1.250.000 €»
export const formatearPrecio = (precio: number | null): string =>
	precio === null || !Number.isFinite(precio) || precio <= 0 ? 'Precio a consultar' : `${conPuntos(precio)} €`

// 85 → «85 m²»
export const formatearSuperficie = (superficie: number | null): string =>
	superficie === null || !Number.isFinite(superficie) || superficie <= 0 ? '—' : `${conPuntos(superficie)} m²`

export const formatearHabitaciones = (habitaciones: number | null): string =>
	habitaciones === null || !Number.isFinite(habitaciones) || habitaciones < 0 ? '—' : String(habitaciones)

// «Madrid, Madrid» → «Madrid»; ciudad y provincia distintas → «Getafe, Madrid»
export const formatearLugar = (ciudad: string | null, provincia: string | null): string | null => {
	const c = ciudad?.trim() ?? ''
	const p = provincia?.trim() ?? ''
	if (c === '' && p === '') return null
	if (c === '') return p
	if (p === '' || p.toLowerCase() === c.toLowerCase()) return c
	return `${c}, ${p}`
}

export const tienePrecio = (precio: number | null): precio is number =>
	precio !== null && Number.isFinite(precio) && precio > 0

// 285000 € / 95 m² → «3.000 €/m²»; null si falta alguno de los dos
export const formatearPrecioMetro = (precio: number | null, superficie: number | null): string | null =>
	!tienePrecio(precio) || superficie === null || !Number.isFinite(superficie) || superficie <= 0
		? null
		: `${conPuntos(precio / superficie)} €/m²`
