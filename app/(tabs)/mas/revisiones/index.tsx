import Ionicons from '@expo/vector-icons/Ionicons'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { getRevisionesPendientes } from '@/api/revision'
import { Cargando, ESPACIO, EstadoError, EstadoVacio, Pantalla, Tarjeta, Texto, useColores } from '@/ui'

import type { RevisionLlamada } from '@/api/revision'

const fecha = (iso: string | null): string =>
	iso === null
		? ''
		: new Date(iso).toLocaleString('es-ES', {
				day: 'numeric',
				month: 'short',
				hour: '2-digit',
				minute: '2-digit',
			})

// llamadas grabadas cuya transcripción y propuesta de la IA están pendientes de revisar
export default function Revisiones() {
	const router = useRouter()
	const colores = useColores()
	const [estado, setEstado] = useState<
		{ paso: 'cargando' } | { paso: 'error' } | { paso: 'listo'; items: RevisionLlamada[] }
	>({ paso: 'cargando' })

	const cargar = useCallback(() => {
		getRevisionesPendientes()
			.then(r => setEstado({ paso: 'listo', items: r.items }))
			.catch(() => setEstado({ paso: 'error' }))
	}, [])

	useFocusEffect(cargar)

	if (estado.paso === 'cargando')
		return (
			<Pantalla titulo="Revisar llamadas">
				<Cargando />
			</Pantalla>
		)
	if (estado.paso === 'error')
		return (
			<Pantalla titulo="Revisar llamadas">
				<EstadoError onReintentar={cargar} />
			</Pantalla>
		)
	return (
		<Pantalla titulo="Revisar llamadas">
			{estado.items.length === 0 ? (
				<EstadoVacio
					titulo="Nada por revisar"
					texto="Cuando subas la grabación de una llamada, aquí saldrá su resumen y las tareas que propone la IA."
					icono="checkmark-done-outline"
				/>
			) : null}
			{estado.items.map(r => (
				<Tarjeta
					key={r.llamadaId}
					variante={r.estado === 'lista' ? 'destacada' : 'normal'}
					onPress={() => router.push(`/mas/revisiones/${r.llamadaId}`)}
					accessibilityLabel={`Llamada con ${r.clienteNombre ?? 'cliente'}`}
				>
					<View style={estilos.fila}>
						<Ionicons
							name={r.estado === 'lista' ? 'sparkles-outline' : 'hourglass-outline'}
							size={28}
							color={colores.primario}
						/>
						<View style={estilos.textos}>
							<Texto variante="subtitulo">{r.clienteNombre ?? 'Cliente'}</Texto>
							<Texto variante="suave">
								{r.estado === 'lista' ? 'Lista para revisar' : 'Transcribiendo…'} · {fecha(r.fecha)}
							</Texto>
						</View>
						<Ionicons name="chevron-forward" size={24} color={colores.textoSuave} />
					</View>
				</Tarjeta>
			))}
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	textos: { flex: 1 },
})
