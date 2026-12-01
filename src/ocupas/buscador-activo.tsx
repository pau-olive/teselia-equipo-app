import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { getActivos } from '@/api'
import { Campo, ESPACIO, Fila, Tarjeta, Texto, useColores } from '@/ui'

import type { ActivoResumen } from '@/api'

export type ActivoElegido = { id: string; titulo: string; detalle: string | null }

type Props = {
	etiqueta: string
	placeholder: string
	onElegir: (activo: ActivoElegido) => void
	desactivado?: boolean
}

const ESPERA_MS = 350
const RESULTADOS = 6

const detalleDe = (a: ActivoResumen): string | null =>
	[a.ciudad, a.provincia].filter((p): p is string => p !== null && p !== '').join(' · ') || null

// buscador de activo (AssetCombobox de la web): escribe y elige uno de la lista
export const BuscadorActivo = ({ etiqueta, placeholder, onElegir, desactivado = false }: Props) => {
	const colores = useColores()
	const [texto, setTexto] = useState('')
	const [resultados, setResultados] = useState<ActivoResumen[]>([])
	const [buscando, setBuscando] = useState(false)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const q = texto.trim()
		if (q.length < 2) {
			setResultados([])
			setBuscando(false)
			return
		}
		let vivo = true
		setBuscando(true)
		const espera = setTimeout(() => {
			getActivos({ q, limit: RESULTADOS })
				.then(r => {
					if (!vivo) return
					setResultados(r.items)
					setError(null)
				})
				.catch((e: unknown) => {
					if (vivo) setError(e instanceof Error ? e.message : 'No se ha podido buscar.')
				})
				.finally(() => {
					if (vivo) setBuscando(false)
				})
		}, ESPERA_MS)
		return () => {
			vivo = false
			clearTimeout(espera)
		}
	}, [texto])

	return (
		<View style={estilos.caja}>
			<Campo
				etiqueta={etiqueta}
				icono="search"
				placeholder={placeholder}
				value={texto}
				onChangeText={setTexto}
				editable={!desactivado}
				autoCorrect={false}
				returnKeyType="search"
				error={error}
			/>
			{buscando ? (
				<View style={estilos.estado}>
					<ActivityIndicator size="small" color={colores.primario} />
					<Texto variante="pequeno">Buscando…</Texto>
				</View>
			) : resultados.length > 0 ? (
				<Tarjeta variante="plana" style={estilos.grupo}>
					{resultados.map((a, i) => (
						<Fila
							key={a.id}
							titulo={a.titulo === '' ? 'Activo sin título' : a.titulo}
							subtitulo={detalleDe(a) ?? undefined}
							icono="business-outline"
							ultima={i === resultados.length - 1}
							onPress={() => {
								onElegir({ id: a.id, titulo: a.titulo, detalle: detalleDe(a) })
								setTexto('')
								setResultados([])
							}}
						/>
					))}
				</Tarjeta>
			) : texto.trim().length >= 2 && error === null ? (
				<Texto variante="pequeno">Ningún activo coincide.</Texto>
			) : null}
		</View>
	)
}

const estilos = StyleSheet.create({
	caja: { gap: ESPACIO.s },
	estado: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	grupo: { padding: 0, gap: 0, overflow: 'hidden' },
})
