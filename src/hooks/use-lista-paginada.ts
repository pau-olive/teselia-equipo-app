import { useCallback, useEffect, useRef, useState } from 'react'

import { ApiError } from '@/api/cliente'

import type { Lista } from '@/api/tipos'

const POR_PAGINA = 30

type Pagina = { limit: number; offset: number }

export type ListaPaginada<T> = {
	datos: T[]
	total: number
	cargando: boolean
	recargando: boolean
	cargandoMas: boolean
	error: string | null
	hayMas: boolean
	recargar: () => void
	cargarMas: () => void
}

const mensajeDe = (error: unknown): string =>
	error instanceof ApiError ? error.message : 'No se ha podido cargar. Revisa la conexión.'

// feeds <Lista>: pass a loader that receives { limit, offset } and returns { items, total }.
// `deps` (search text, filters…) restart the list from the first page.
export const useListaPaginada = <T>(
	cargar: (pagina: Pagina) => Promise<Lista<T>>,
	deps: readonly unknown[] = [],
): ListaPaginada<T> => {
	const [datos, setDatos] = useState<T[]>([])
	const [total, setTotal] = useState(0)
	const [cargando, setCargando] = useState(true)
	const [recargando, setRecargando] = useState(false)
	const [cargandoMas, setCargandoMas] = useState(false)
	const [error, setError] = useState<string | null>(null)
	// drops responses from an older search that arrive after a newer one
	const turno = useRef(0)
	const cargarRef = useRef(cargar)
	cargarRef.current = cargar

	const primeraPagina = useCallback(async (esRecarga: boolean) => {
		const miTurno = ++turno.current
		if (esRecarga) setRecargando(true)
		else setCargando(true)
		setError(null)
		try {
			const res = await cargarRef.current({ limit: POR_PAGINA, offset: 0 })
			if (miTurno !== turno.current) return
			setDatos(res.items)
			setTotal(res.total)
		} catch (e) {
			if (miTurno === turno.current) setError(mensajeDe(e))
		} finally {
			if (miTurno === turno.current) {
				setCargando(false)
				setRecargando(false)
			}
		}
	}, [])

	useEffect(() => {
		void primeraPagina(false)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, deps)

	const cargarMas = useCallback(() => {
		if (cargandoMas || datos.length >= total) return
		const miTurno = turno.current
		setCargandoMas(true)
		cargarRef
			.current({ limit: POR_PAGINA, offset: datos.length })
			.then(res => {
				if (miTurno !== turno.current) return
				setDatos(previos => [...previos, ...res.items])
				setTotal(res.total)
			})
			.catch((e: unknown) => {
				if (miTurno === turno.current) setError(mensajeDe(e))
			})
			.finally(() => setCargandoMas(false))
	}, [cargandoMas, datos.length, total])

	return {
		datos,
		total,
		cargando,
		recargando,
		cargandoMas,
		error,
		hayMas: datos.length < total,
		recargar: () => void primeraPagina(true),
		cargarMas,
	}
}
