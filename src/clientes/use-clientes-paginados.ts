import { useCallback, useEffect, useRef, useState } from 'react'

import { ApiError } from '@/api'
import { getClientesMovil } from '@/api/clientes'

import type { ClienteResumenMovil } from '@/api/clientes'
import type { ListaPaginada } from '@/hooks/use-lista-paginada'

const POR_PAGINA = 30

const mensajeDe = (error: unknown): string =>
	error instanceof ApiError ? error.message : 'No se ha podido cargar. Revisa la conexión.'

// como useListaPaginada, pero pagina con `siguienteOffset` del backend y quita clientes
// repetidos al juntar páginas (la web da una fila por cliente+activo)
export const useClientesPaginados = (q: string, mios: boolean): ListaPaginada<ClienteResumenMovil> => {
	const [datos, setDatos] = useState<ClienteResumenMovil[]>([])
	const [total, setTotal] = useState(0)
	const [offset, setOffset] = useState(0)
	const [cargando, setCargando] = useState(true)
	const [recargando, setRecargando] = useState(false)
	const [cargandoMas, setCargandoMas] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const turno = useRef(0)

	const pide = useCallback(
		(desde: number) => getClientesMovil({ q, mios, limit: POR_PAGINA, offset: desde }),
		[q, mios],
	)

	const primeraPagina = useCallback(
		async (esRecarga: boolean) => {
			const miTurno = ++turno.current
			if (esRecarga) setRecargando(true)
			else setCargando(true)
			setError(null)
			try {
				const res = await pide(0)
				if (miTurno !== turno.current) return
				setDatos(res.items)
				setTotal(res.total)
				setOffset(res.siguienteOffset ?? res.items.length)
			} catch (e) {
				if (miTurno === turno.current) setError(mensajeDe(e))
			} finally {
				if (miTurno === turno.current) {
					setCargando(false)
					setRecargando(false)
				}
			}
		},
		[pide],
	)

	useEffect(() => {
		void primeraPagina(false)
	}, [primeraPagina])

	const hayMas = offset < total

	const cargarMas = useCallback(() => {
		if (cargandoMas || !hayMas) return
		const miTurno = turno.current
		setCargandoMas(true)
		pide(offset)
			.then(res => {
				if (miTurno !== turno.current) return
				setDatos(previos => {
					const vistos = new Set(previos.map(c => c.id))
					return [...previos, ...res.items.filter(c => !vistos.has(c.id))]
				})
				setTotal(res.total)
				// si el backend no avanza, se corta para no pedir la misma página sin fin
				const siguiente = res.siguienteOffset ?? offset + res.items.length
				setOffset(siguiente > offset ? siguiente : total)
			})
			.catch((e: unknown) => {
				if (miTurno === turno.current) setError(mensajeDe(e))
			})
			.finally(() => setCargandoMas(false))
	}, [cargandoMas, hayMas, offset, pide, total])

	return {
		datos,
		total,
		cargando,
		recargando,
		cargandoMas,
		error,
		hayMas,
		recargar: () => void primeraPagina(true),
		cargarMas,
	}
}
