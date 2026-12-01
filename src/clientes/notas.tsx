import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { ApiError, crearNotaCliente } from '@/api'
import { fechaCorta } from '@/clientes/formato'
import { Boton, Campo, ESPACIO, Seccion, Tarjeta, Texto } from '@/ui'
import { Iniciales } from '@/ui/iniciales'

import type { ClienteDetalleMovil } from '@/api/clientes'
import type { Id } from '@/api'

type Props = {
	clienteId: Id
	notas: ClienteDetalleMovil['notas']
	// se llama tras guardar para volver a pedir la ficha
	onGuardada: () => void
}

const VISIBLES = 5

export const NotasCliente = ({ clienteId, notas, onGuardada }: Props) => {
	const [texto, setTexto] = useState('')
	const [guardando, setGuardando] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [verTodas, setVerTodas] = useState(false)

	const guardar = () => {
		const limpio = texto.trim()
		if (limpio === '') {
			setError('Escribe la nota antes de guardarla.')
			return
		}
		setGuardando(true)
		setError(null)
		crearNotaCliente(clienteId, limpio)
			.then(() => {
				setTexto('')
				onGuardada()
			})
			.catch((e: unknown) => {
				if (e instanceof ApiError && e.status === 403) setError('No tienes permiso para añadir notas.')
				else setError(e instanceof ApiError ? e.message : 'No se ha podido guardar. Revisa la conexión.')
			})
			.finally(() => setGuardando(false))
	}

	const visibles = verTodas ? notas : notas.slice(0, VISIBLES)
	const hayMas = notas.length > VISIBLES && !verTodas

	return (
		<Seccion titulo={notas.length === 0 ? 'Notas' : `Notas (${notas.length})`}>
			<Tarjeta>
				<Campo
					etiqueta="Nueva nota"
					placeholder="Escribe aquí lo que hablaste…"
					value={texto}
					onChangeText={t => {
						setTexto(t)
						if (error !== null) setError(null)
					}}
					multiline
					error={error}
				/>
				<Boton
					texto="Guardar nota"
					icono="create-outline"
					variante="secundario"
					cargando={guardando}
					onPress={guardar}
				/>
			</Tarjeta>
			{notas.length === 0 ? (
				<Texto variante="suave">Todavía no hay notas.</Texto>
			) : (
				visibles.map(nota => (
					<Tarjeta key={nota.id} variante="plana">
						<View style={estilos.autor}>
							<Iniciales nombre={nota.autor} tamano={32} />
							<Texto variante="pequeno" numberOfLines={1} style={estilos.flex}>
								{[nota.autor, fechaCorta(nota.fecha)].filter(Boolean).join(' · ')}
							</Texto>
						</View>
						<Texto>{nota.texto}</Texto>
					</Tarjeta>
				))
			)}
			{hayMas ? (
				<Boton
					texto={`Ver las ${notas.length} notas`}
					variante="fantasma"
					icono="chevron-down"
					onPress={() => setVerTodas(true)}
				/>
			) : null}
		</Seccion>
	)
}

const estilos = StyleSheet.create({
	autor: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	flex: { flex: 1 },
})
