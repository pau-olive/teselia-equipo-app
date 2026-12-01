import { useCallback, useEffect, useRef, useState } from 'react'

import { ApiError } from '@/api/cliente'
import { guardarInvestigacion } from '@/api/investigacion'

import type { ValorCampo } from '@/api/investigacion'

export type EstadoGuardado = 'reposo' | 'pendiente' | 'guardando' | 'guardado' | 'error'

// escribir: espera a que pare de teclear; tocar un botón (sí/no, opción, fecha): casi al momento
export const RETARDO_TEXTO = 900
export const RETARDO_TOQUE = 250

type Pendientes = Record<string, ValorCampo>

// guardado automático con debounce: junta los cambios en un solo PATCH, no lanza dos a la vez,
// reintenta lo que falló al pulsar «Reintentar» y guarda lo pendiente al salir de la pantalla
export const useGuardadoAutomatico = (activoId: string) => {
	const [estado, setEstado] = useState<EstadoGuardado>('reposo')
	const [error, setError] = useState<string | null>(null)
	const pendientes = useRef<Pendientes>({})
	const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
	const enVuelo = useRef<Promise<void> | null>(null)
	const montado = useRef(true)

	const poner = (e: EstadoGuardado) => {
		if (montado.current) setEstado(e)
	}

	const enviar = useCallback(async (): Promise<void> => {
		if (temporizador.current !== null) {
			clearTimeout(temporizador.current)
			temporizador.current = null
		}
		// si hay un guardado en marcha, espera y luego manda lo que se haya juntado mientras
		if (enVuelo.current !== null) {
			await enVuelo.current
		}
		const lote = pendientes.current
		if (Object.keys(lote).length === 0) return
		pendientes.current = {}
		poner('guardando')
		let fallo = false
		const promesa = guardarInvestigacion(activoId, lote)
			.then(() => {
				if (!montado.current) return
				setError(null)
				setEstado(Object.keys(pendientes.current).length > 0 ? 'pendiente' : 'guardado')
			})
			.catch((e: unknown) => {
				// lo que falló vuelve a la cola (sin pisar lo que se haya escrito después)
				pendientes.current = { ...lote, ...pendientes.current }
				fallo = true
				if (!montado.current) return
				setError(e instanceof ApiError ? e.message : 'No se ha podido guardar.')
				setEstado('error')
			})
			.finally(() => {
				enVuelo.current = null
			})
		enVuelo.current = promesa
		await promesa
		// cambios que llegaron durante el envío
		if (montado.current && Object.keys(pendientes.current).length > 0 && !fallo) {
			programar(RETARDO_TOQUE)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [activoId])

	const programar = (retardo: number) => {
		if (temporizador.current !== null) clearTimeout(temporizador.current)
		temporizador.current = setTimeout(() => {
			temporizador.current = null
			void enviar()
		}, retardo)
	}

	const cambiar = (clave: string, valor: ValorCampo, retardo: number = RETARDO_TEXTO) => {
		pendientes.current = { ...pendientes.current, [clave]: valor }
		poner('pendiente')
		programar(retardo)
	}

	// guarda ya lo pendiente (antes de terminar la investigación)
	const vaciar = async (): Promise<boolean> => {
		await enviar()
		return Object.keys(pendientes.current).length === 0
	}

	// al salir de la pantalla no se pierde lo último que se escribió
	useEffect(() => {
		montado.current = true
		return () => {
			montado.current = false
			if (temporizador.current !== null) clearTimeout(temporizador.current)
			const lote = pendientes.current
			if (Object.keys(lote).length > 0) {
				pendientes.current = {}
				void guardarInvestigacion(activoId, lote).catch(() => undefined)
			}
		}
	}, [activoId])

	return { estado, error, cambiar, vaciar, reintentar: () => void enviar() }
}
