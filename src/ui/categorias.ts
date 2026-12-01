
// colores de CATEGORÍA (tipo de cita, tipo de activo…): distinguen cosas del mismo nivel, no dicen
// «bien/mal» como los de estado (exito/peligro/aviso de tema.ts). Cada uno trae su color fuerte
// (icono, texto, franja; AA sobre `suave` y sobre tarjeta) y su fondo suave. Se importa desde
// '@/ui/categorias'. Azul = el primario de la marca; el resto, compañeros sobrios de ese azul.
export type Categoria = 'azul' | 'ambar' | 'violeta' | 'turquesa' | 'gris'

export type ColorCategoria = { color: string; suave: string }

const CLARO: Record<Categoria, ColorCategoria> = {
	azul: { color: '#2563EB', suave: '#EAF0FE' },
	ambar: { color: '#A35F00', suave: '#FFF3DD' },
	violeta: { color: '#6B3FD4', suave: '#F1ECFD' },
	turquesa: { color: '#0B7480', suave: '#E0F3F5' },
	gris: { color: '#5A6478', suave: '#EEF1F6' },
}

const OSCURO: Record<Categoria, ColorCategoria> = {
	azul: { color: '#7AA2FF', suave: '#17233F' },
	ambar: { color: '#F2B04A', suave: '#33270F' },
	violeta: { color: '#B39BFF', suave: '#2A2147' },
	turquesa: { color: '#4FD1DB', suave: '#0F2C30' },
	gris: { color: '#98A3B5', suave: '#1A212C' },
}

export const useCategorias = (): Record<Categoria, ColorCategoria> =>
	CLARO
