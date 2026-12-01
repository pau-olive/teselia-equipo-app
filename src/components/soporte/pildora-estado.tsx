import { Etiqueta } from '@/ui'

import type Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps } from 'react'
import type { Colores } from '@/ui'

const TEXTOS: Record<string, string> = {
	abierta: 'Sin reclamar',
	en_curso: 'En curso',
	resuelta: 'Resuelta',
}

type Tono = 'neutro' | 'marca' | 'exito' | 'peligro' | 'aviso'

// ámbar = esperando a que alguien la coja, azul = alguien la está mirando, verde = resuelta
export const tonoDeEstado = (estado: string): Tono => {
	if (estado === 'abierta') return 'aviso'
	if (estado === 'en_curso') return 'marca'
	if (estado === 'resuelta') return 'exito'
	return 'neutro'
}

export const iconoDeEstado = (estado: string): ComponentProps<typeof Ionicons>['name'] => {
	if (estado === 'abierta') return 'hourglass-outline'
	if (estado === 'en_curso') return 'chatbubbles-outline'
	if (estado === 'resuelta') return 'checkmark-done'
	return 'help-buoy-outline'
}

// color del icono y su fondo suave para el estado (medallón de la lista)
export const coloresDeEstado = (estado: string, colores: Colores): { color: string; fondo: string } => {
	const tono = tonoDeEstado(estado)
	if (tono === 'aviso') return { color: colores.aviso, fondo: colores.avisoSuave }
	if (tono === 'marca') return { color: colores.primario, fondo: colores.primarioSuave }
	if (tono === 'exito') return { color: colores.exito, fondo: colores.exitoSuave }
	return { color: colores.textoSuave, fondo: colores.superficieSuave }
}

type Props = { estado: string; texto?: string }

// píldora de color con el estado de la incidencia
export const PildoraEstado = ({ estado, texto }: Props) => (
	<Etiqueta texto={texto ?? TEXTOS[estado] ?? estado} tono={tonoDeEstado(estado)} punto />
)
