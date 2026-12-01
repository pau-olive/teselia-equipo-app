import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, View } from 'react-native'

import { getClientesMovil } from '@/api/clientes'
import { ApiError } from '@/api/cliente'
import { registrarLlamada } from '@/api/llamadas'
import { guardarLlamadaReciente } from '@/grabaciones-ios/almacen'
import { leerEntrante, olvidarEntrante } from '@/llamadas/entrantes-ios'
import { Aviso, Boton, Campo, ESPACIO, Pantalla, Tarjeta, Texto, useColores } from '@/ui'

import type { ClienteResumenMovil } from '@/api/clientes'
import type { LlamadaEntrante } from '@/llamadas/entrantes-ios'

const hora = (ms: number): string =>
	new Date(ms).toLocaleString('es-ES', { weekday: 'short', hour: '2-digit', minute: '2-digit' })

// iPhone: apuntar en un cliente una llamada que te han hecho y luego compartir su grabación de iOS
// (Notas → Compartir → Teselia Equipo), que se asocia sola a esta llamada
export default function LlamadaEntrantePantalla() {
	const colores = useColores()
	const [llamada] = useState<LlamadaEntrante | null>(leerEntrante)
	const [q, setQ] = useState('')
	const [clientes, setClientes] = useState<ClienteResumenMovil[]>([])
	const [buscando, setBuscando] = useState(false)
	const [guardando, setGuardando] = useState<string | null>(null)
	const [hecho, setHecho] = useState<string | null>(null)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const texto = q.trim()
		if (texto.length < 2) {
			setClientes([])
			return
		}
		setBuscando(true)
		const t = setTimeout(() => {
			getClientesMovil({ q: texto, limit: 15 })
				.then(r => {
					const vistos = new Set<string>()
					setClientes(
						r.items.filter(c => (vistos.has(String(c.id)) ? false : (vistos.add(String(c.id)), true))),
					)
				})
				.catch(() => setClientes([]))
				.finally(() => setBuscando(false))
		}, 350)
		return () => clearTimeout(t)
	}, [q])

	const apuntar = async (c: ClienteResumenMovil) => {
		if (llamada === null) return
		setGuardando(String(c.id))
		setError(null)
		const base = {
			clienteId: c.id,
			telefono: c.telefono ?? '',
			inicio: new Date(llamada.inicio).toISOString(),
			fin: new Date(llamada.fin).toISOString(),
			duracionSeg: llamada.duracionSeg,
			resultado: 'contesto' as const,
			plataforma: 'ios' as const,
			directa: false,
		}
		try {
			let id: string
			try {
				// el servidor puede no aceptar aún «entrante»: entonces va como llamada normal con la nota
				id = String(
					(
						await registrarLlamada({
							...base,
							origen: 'entrante' as never,
							nota: 'Llamada entrante (iPhone)',
						})
					).id,
				)
			} catch (e) {
				if (!(e instanceof ApiError) || e.status !== 400) throw e
				id = String(
					(await registrarLlamada({ ...base, origen: 'app', nota: 'Llamada entrante (iPhone)' })).id,
				)
			}
			await guardarLlamadaReciente({
				llamadaId: id,
				clienteId: String(c.id),
				cliente: c.nombre,
				inicio: base.inicio,
				fin: base.fin,
				grabacionSubida: null,
			})
			olvidarEntrante()
			setHecho(c.nombre)
		} catch (e) {
			setError(e instanceof Error ? e.message : 'No se ha podido apuntar la llamada.')
		} finally {
			setGuardando(null)
		}
	}

	if (llamada === null)
		return (
			<Pantalla titulo="Llamada entrante">
				<Aviso tono="info" titulo="No hay ninguna llamada entrante pendiente">
					Cuando te llame alguien y cuelgues con la app abierta, te avisaremos para apuntarla.
				</Aviso>
				<Boton texto="Volver" variante="secundario" onPress={() => router.back()} />
			</Pantalla>
		)

	if (hecho !== null)
		return (
			<Pantalla titulo="Llamada entrante">
				<Aviso tono="exito" titulo={`Llamada apuntada en ${hecho}`}>
					Ahora sube la grabación: abre Notas, toca la grabación de la llamada › Compartir › Teselia Equipo. Se
					asociará sola a esta llamada y la IA la revisará.
				</Aviso>
				<Boton texto="Hecho" onPress={() => router.replace('/mas')} />
			</Pantalla>
		)

	return (
		<Pantalla titulo="Llamada entrante">
			<Tarjeta relleno="amplio">
				<Texto variante="subtitulo">
					Te han llamado · {hora(llamada.conectada)} · {Math.max(1, Math.round(llamada.duracionSeg / 60))} min
				</Texto>
				<Texto variante="suave">
					El iPhone no deja a las apps saber qué número llamó: busca y elige el cliente. Si era personal,
					descártala.
				</Texto>
			</Tarjeta>
			{error ? (
				<Aviso tono="error" titulo="No se ha apuntado">
					{error}
				</Aviso>
			) : null}
			<Campo
				etiqueta="Buscar cliente"
				icono="search"
				value={q}
				onChangeText={setQ}
				placeholder="Nombre o teléfono"
				autoFocus
			/>
			{buscando ? <ActivityIndicator color={colores.primario} /> : null}
			<View style={{ gap: ESPACIO.s }}>
				{clientes.map(c => (
					<Pressable
						key={String(c.id)}
						onPress={() => void apuntar(c)}
						disabled={guardando !== null}
						accessibilityLabel={`Apuntar en ${c.nombre}`}
					>
						<Tarjeta>
							<Texto variante="subtitulo">{c.nombre}</Texto>
							<Texto variante="suave">
								{[c.telefono, c.fase].filter(Boolean).join(' · ')}
								{guardando === String(c.id) ? ' · guardando…' : ''}
							</Texto>
						</Tarjeta>
					</Pressable>
				))}
			</View>
			<Boton
				texto="No era un cliente (descartar)"
				variante="fantasma"
				onPress={() => {
					olvidarEntrante()
					router.back()
				}}
			/>
		</Pantalla>
	)
}
