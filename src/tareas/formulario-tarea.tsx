import { useState } from 'react'
import { Alert, StyleSheet, View } from 'react-native'

import { SelectorCliente } from '@/tareas/selector-cliente'
import { SelectorFecha } from '@/tareas/selector-fecha'
import { nuevoVence } from '@/tareas/fechas'
import { Boton, Campo, ESPACIO, Seccion, Tarjeta } from '@/ui'

import type { Tarea } from '@/api'
import type { ClienteElegido } from '@/tareas/selector-cliente'

export type DatosTarea = {
	titulo: string
	descripcion: string
	vence: string | null
	cliente: ClienteElegido | null
}

type Props = {
	// null = new task
	inicial: Tarea | null
	textoGuardar: string
	onGuardar: (datos: DatosTarea) => Promise<void>
}

export const FormularioTarea = ({ inicial, textoGuardar, onGuardar }: Props) => {
	const [titulo, setTitulo] = useState(inicial?.titulo ?? '')
	const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '')
	const [vence, setVence] = useState<string | null>(inicial?.vence ?? null)
	const [cliente, setCliente] = useState<ClienteElegido | null>(
		inicial?.clienteId != null
			? { id: inicial.clienteId, nombre: inicial.clienteNombre ?? 'Cliente' }
			: null,
	)
	const [errorTitulo, setErrorTitulo] = useState<string | null>(null)
	const [guardando, setGuardando] = useState(false)

	const guardar = () => {
		if (titulo.trim() === '') {
			setErrorTitulo('Escribe un título')
			return
		}
		setGuardando(true)
		onGuardar({ titulo: titulo.trim(), descripcion: descripcion.trim(), vence, cliente })
			.catch((e: Error) => {
				Alert.alert('No se ha podido guardar', e.message)
			})
			.finally(() => setGuardando(false))
	}

	return (
		<>
			<Seccion titulo="Qué hay que hacer">
				<Tarjeta relleno="amplio">
					<Campo
						etiqueta="Título"
						placeholder="Ej.: Llamar para confirmar la visita"
						icono="create-outline"
						value={titulo}
						onChangeText={t => {
							setTitulo(t)
							if (errorTitulo !== null) setErrorTitulo(null)
						}}
						error={errorTitulo}
						autoFocus={inicial === null}
						returnKeyType="next"
						maxLength={500}
					/>
					<Campo
						etiqueta="Notas (opcional)"
						placeholder="Detalles, dirección, qué decir…"
						value={descripcion}
						onChangeText={setDescripcion}
						multiline
						maxLength={5000}
					/>
				</Tarjeta>
			</Seccion>
			<SelectorFecha
				vence={vence}
				onCambiar={dia => setVence(nuevoVence(dia, vence))}
				onQuitar={() => setVence(null)}
			/>
			<SelectorCliente cliente={cliente} onElegir={setCliente} soloLectura={inicial !== null} />
			<View style={estilos.pie}>
				<Boton texto={textoGuardar} icono="checkmark" cargando={guardando} onPress={guardar} />
			</View>
		</>
	)
}

const estilos = StyleSheet.create({
	pie: { marginTop: ESPACIO.m },
})
