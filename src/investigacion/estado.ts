import { textoFecha, urgenciaDe } from '@/investigacion/formato'

type Tono = 'neutro' | 'marca' | 'exito' | 'peligro' | 'aviso'

export type EstadoVisible = { texto: string; tono: Tono; icono: 'checkmark-circle' | 'time' | 'alert-circle' | 'calendar' | 'calendar-outline' }

const HECHAS = new Set(['hecha', 'hecho', 'terminada', 'terminado', 'completada', 'done'])

export const esHecha = (estado: string | null | undefined): boolean =>
	estado !== null && estado !== undefined && HECHAS.has(estado.toLowerCase())

// píldora de estado de una investigación: hecha (verde), hoy (ámbar), atrasada (rojo), programada (azul)
export const estadoVisible = (hecha: boolean, programadaPara: string | null): EstadoVisible => {
	if (hecha) return { texto: 'Hecha', tono: 'exito', icono: 'checkmark-circle' }
	const urgencia = urgenciaDe(programadaPara)
	const fecha = textoFecha(programadaPara)
	if (urgencia === 'hoy') return { texto: fecha ?? 'Hoy', tono: 'aviso', icono: 'time' }
	if (urgencia === 'vencida') return { texto: `Atrasada · ${fecha ?? ''}`, tono: 'peligro', icono: 'alert-circle' }
	if (urgencia === 'futura') return { texto: fecha ?? 'Programada', tono: 'marca', icono: 'calendar' }
	return { texto: 'Sin fecha', tono: 'neutro', icono: 'calendar-outline' }
}
