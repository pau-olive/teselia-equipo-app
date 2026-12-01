import type { Tarea } from '@/api/tipos'

// there is no GET /tareas/:id: the list hands the tapped task to the edit screen through here
const tareas = new Map<string, Tarea>()

export const recordarTarea = (tarea: Tarea): void => {
	tareas.set(tarea.id, tarea)
}

export const tareaRecordada = (id: string): Tarea | undefined => tareas.get(id)

// bumped after a create / edit so the list reloads when it comes back into view
let version = 0

export const marcarCambios = (): void => {
	version += 1
}

export const versionDeCambios = (): number => version
