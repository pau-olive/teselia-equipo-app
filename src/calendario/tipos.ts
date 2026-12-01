import type Ionicons from '@expo/vector-icons/Ionicons'
import type { TipoEvento } from '@/api/calendario'
import type { Categoria } from '@/ui/categorias'
import type { ComponentProps } from 'react'

type NombreIcono = ComponentProps<typeof Ionicons>['name']

// cómo se ve cada tipo de cita: icono (relleno para el nodo de la línea de tiempo) y color
export const TIPOS: Record<TipoEvento, { icono: NombreIcono; nombre: string; categoria: Categoria }> = {
	llamada: { icono: 'call', nombre: 'Llamada', categoria: 'azul' },
	visita: { icono: 'home', nombre: 'Visita', categoria: 'ambar' },
	tarea: { icono: 'checkbox', nombre: 'Tarea', categoria: 'turquesa' },
	evento: { icono: 'calendar', nombre: 'Evento', categoria: 'violeta' },
}

export const tipoDe = (tipo: TipoEvento) => TIPOS[tipo] ?? TIPOS.evento

// orden fijo de los puntos de la tira de semanas
export const ORDEN_TIPOS: TipoEvento[] = ['llamada', 'visita', 'tarea', 'evento']
