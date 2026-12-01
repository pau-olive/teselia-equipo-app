import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'

import { getTareas } from '@/api'
import { editarTarea } from '@/api/tareas'
import { FormularioTarea } from '@/tareas/formulario-tarea'
import { marcarCambios, recordarTarea, tareaRecordada } from '@/tareas/memoria'
import { StyleSheet, View } from 'react-native'

import { estaVencida, venceHoy } from '@/tareas/fechas'
import { ESPACIO, Etiqueta, EstadoError, Pantalla } from '@/ui'
import { Esqueleto, TarjetaEsqueleto } from '@/ui/esqueleto-pulso'

import type { Tarea } from '@/api'
import type { EdicionTarea } from '@/api/tareas'

// no single-task endpoint: if the list did not hand it over (app reopened here), look it up
const buscarTarea = async (id: string): Promise<Tarea> => {
	for (const estado of ['pendientes', 'hechas'] as const) {
		const res = await getTareas({ estado, limit: 100 })
		const tarea = res.items.find(t => t.id === id)
		if (tarea !== undefined) return tarea
	}
	throw new Error('No se ha encontrado la tarea.')
}

export default function EditarTarea() {
	const { id } = useLocalSearchParams<{ id: string }>()
	const [tarea, setTarea] = useState<Tarea | null>(() => tareaRecordada(id) ?? null)
	const [error, setError] = useState<string | null>(null)

	const cargar = () => {
		setError(null)
		buscarTarea(id)
			.then(t => {
				recordarTarea(t)
				setTarea(t)
			})
			.catch((e: Error) => setError(e.message))
	}

	useEffect(() => {
		if (tarea === null) cargar()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [id])

	if (error !== null) {
		return (
			<Pantalla titulo="Editar tarea" scroll={false}>
				<EstadoError mensaje={error} onReintentar={cargar} />
			</Pantalla>
		)
	}
	if (tarea === null) {
		return (
			<Pantalla titulo="Editar tarea">
				<View style={estilos.cargando} accessibilityLabel="Cargando la tarea" accessibilityRole="progressbar">
					<Esqueleto ancho={120} alto={28} />
					<TarjetaEsqueleto lineas={3} />
					<Esqueleto alto={56} />
				</View>
			</Pantalla>
		)
	}

	const vencida = !tarea.hecha && estaVencida(tarea.vence)

	return (
		<Pantalla titulo="Editar tarea">
			<View style={estilos.estado}>
				{tarea.hecha ? (
					<Etiqueta texto="Hecha" tono="exito" punto />
				) : vencida ? (
					<Etiqueta texto="Vencida" tono="peligro" punto />
				) : venceHoy(tarea.vence) ? (
					<Etiqueta texto="Vence hoy" tono="aviso" punto />
				) : (
					<Etiqueta texto="Pendiente" tono="marca" punto />
				)}
			</View>
			<FormularioTarea
				inicial={tarea}
				textoGuardar="Guardar cambios"
				onGuardar={async datos => {
					// only what changed: an untouched date keeps its hour on the server
					const cambios: EdicionTarea = {}
					if (datos.titulo !== tarea.titulo) cambios.titulo = datos.titulo
					if (datos.descripcion !== (tarea.descripcion ?? '')) cambios.descripcion = datos.descripcion
					if (datos.vence !== tarea.vence) cambios.vence = datos.vence
					if (Object.keys(cambios).length > 0) {
						await editarTarea(tarea.id, cambios)
						marcarCambios()
					}
					router.back()
				}}
			/>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	estado: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	cargando: { gap: ESPACIO.m },
})
