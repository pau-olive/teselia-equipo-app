// módulo nativo local (android: ACTION_CALL + estado del teléfono · ios: CXCallObserver).
// es opcional: en expo go o en web no existe y la app cae a `tel:` sin seguimiento.
import { NativeModule, requireOptionalNativeModule } from 'expo'

// marcando: descolgado/saliendo · conectada: el otro ha contestado (solo ios) ·
// colgada: terminó · entrante: llamada recibida (se ignora)
export type EstadoLlamadaNativo = 'marcando' | 'conectada' | 'colgada' | 'entrante'

export type EventoEstadoLlamada = {
	estado: EstadoLlamadaNativo
	// epoch en milisegundos
	momento: number
	// ios: true si la llamada la hace el móvil, false si te llaman
	saliente?: boolean
	// ios: al colgar una entrante que se cogió, sus datos (json: inicio, conectada, fin, duracionSeg)
	entrante?: string
}

type Eventos = {
	onEstadoLlamada: (evento: EventoEstadoLlamada) => void
}

declare class ModuloTeseliaLlamadas extends NativeModule<Eventos> {
	puedeLlamarDirecto(): boolean
	hayLlamadaEnCurso(): boolean
	llamarDirecto(numero: string): Promise<boolean>
	empezarEscucha(): Promise<boolean>
	pararEscucha(): Promise<void>
	// ios: última llamada entrante cogida y colgada (json) o null
	leerEntrante?(): string | null
	borrarEntrante?(): void
}

export const TeseliaLlamadas = requireOptionalNativeModule<ModuloTeseliaLlamadas>('TeseliaLlamadas')
