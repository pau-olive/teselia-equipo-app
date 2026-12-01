import { router } from 'expo-router'

import { crearTarea } from '@/api'
import { FormularioTarea } from '@/tareas/formulario-tarea'
import { marcarCambios } from '@/tareas/memoria'
import { Pantalla } from '@/ui'

export default function NuevaTarea() {
	return (
		<Pantalla titulo="Nueva tarea">
			<FormularioTarea
				inicial={null}
				textoGuardar="Crear tarea"
				onGuardar={async datos => {
					await crearTarea({
						titulo: datos.titulo,
						descripcion: datos.descripcion === '' ? undefined : datos.descripcion,
						vence: datos.vence ?? undefined,
						clienteId: datos.cliente?.id,
					})
					marcarCambios()
					router.back()
				}}
			/>
		</Pantalla>
	)
}
