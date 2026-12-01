import type { MarcaActivo } from '@/api/ocupas'

// fases y marcas de Ocupas, copiadas TAL CUAL de la web (mismos valores, nombres y orden):
// - fases de gestión del ocupa: backend-web src/lib/utils/ocupa-gestion-fase.ts + es.json
//   ocupas.gestionFases (colores: tokens --fase-nuevo/--fase-conversacion/--fase-oferta/
//   --fase-reserva/--success de globals, pasados a hex)
// - marcas del activo: backend-web src/lib/utils/ocupa-estado.ts (OCUPA_ESTADO_CONFIG) + es.json
//   ocupas.estados
// Son colores de negocio fijos (iguales en la web y en el mapa), por eso no salen de tema.ts.

export type FaseGestion = { valor: string; etiqueta: string; color: string }

export const FASES_GESTION: FaseGestion[] = [
	{ valor: 'visitado', etiqueta: 'Visitado', color: '#0DA2E7' },
	{ valor: 'papel_entregado', etiqueta: 'Papel entregado', color: '#895AF6' },
	{ valor: 'contacto_externo', etiqueta: 'Contacto externo', color: '#F59F0A' },
	{ valor: 'contacto_ocupa', etiqueta: 'Contacto ocupa', color: '#F97415' },
	{ valor: 'visitado_dentro', etiqueta: 'Visitado por dentro', color: '#0F7B4E' },
]

// todo ocupa se registra en «Visitado» salvo que se elija otra (OCUPA_GESTION_FASE_INICIAL)
export const FASE_INICIAL = 'visitado'

const esHex = (c: string | null | undefined): c is string =>
	typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c)

// fase conocida → la de la web; desconocida → lo que diga el servidor
export const faseDe = (
	valor: string | null | undefined,
	etiqueta?: string | null,
	color?: string | null,
): FaseGestion | null => {
	if (valor === null || valor === undefined || valor === '') return null
	const conocida = FASES_GESTION.find(f => f.valor === valor)
	if (conocida !== undefined) return conocida
	return { valor, etiqueta: etiqueta ?? valor.replace(/_/g, ' '), color: esHex(color) ? color : '#5A6478' }
}

export type EstadoMarca = {
	valor: string
	etiqueta: string
	color: string
	borde: string
	// texto encima del relleno
	sobre: string
}

export const ESTADOS_MARCA: EstadoMarca[] = [
	{ valor: 'ocupa_visitado', etiqueta: 'Ocupa visitado', color: '#EC4899', borde: '#EC4899', sobre: '#FFFFFF' },
	{ valor: 'papel_entregado', etiqueta: 'Papel entregado', color: '#FFFFFF', borde: '#374151', sobre: '#111827' },
	{ valor: 'contacto_externo', etiqueta: 'Contacto externo', color: '#9CA3AF', borde: '#9CA3AF', sobre: '#111827' },
	{ valor: 'contacto_ocupa', etiqueta: 'Contacto ocupa', color: '#111827', borde: '#111827', sobre: '#FFFFFF' },
	{ valor: 'visitado_dentro', etiqueta: 'Visitado por dentro', color: '#16A34A', borde: '#16A34A', sobre: '#FFFFFF' },
]

// la bolita de un activo: el estado más avanzado entre sus marcas y la fase de sus ocupas
// (faseConOcupas de la web; la fase «visitado» del ocupa equivale a «ocupa_visitado»)
export const estadoMasAvanzado = (marcas: MarcaActivo[], fase: string | null): EstadoMarca | null => {
	const valores = marcas.map(m => m.estado)
	if (fase !== null) valores.push(fase === 'visitado' ? 'ocupa_visitado' : fase)
	let mejor = -1
	for (const v of valores) mejor = Math.max(mejor, ESTADOS_MARCA.findIndex(e => e.valor === v))
	return mejor >= 0 ? (ESTADOS_MARCA[mejor] ?? null) : null
}

const dos = (n: number): string => String(n).padStart(2, '0')

// dd/mm/aaaa (formatMarcaDia de la web)
export const formatoDia = (iso: string | null): string | null => {
	if (iso === null) return null
	const d = new Date(iso)
	return Number.isNaN(d.getTime()) ? null : `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`
}

// dd/mm/aaaa HH:mm (formatMarcaFecha de la web)
export const formatoFecha = (iso: string | null): string | null => {
	const dia = formatoDia(iso)
	if (dia === null || iso === null) return null
	const d = new Date(iso)
	return `${dia} ${dos(d.getHours())}:${dos(d.getMinutes())}`
}

// título corto del activo para nombrar un ocupa sin nombre («Ocupa de Piso en Badalona»)
const TITULO_CORTO_MAX = 42
const tituloCorto = (titulo: string): string => {
	const limpio = titulo.trim().replace(/\s+/g, ' ')
	if (limpio.length <= TITULO_CORTO_MAX) return limpio
	const corte = limpio.slice(0, TITULO_CORTO_MAX)
	const espacio = corte.lastIndexOf(' ')
	return `${(espacio > 20 ? corte.slice(0, espacio) : corte).replace(/[\s,.;:·-]+$/, '')}…`
}

// nombre que se enseña: el suyo, «Ocupa de <activo>» o «Ocupa sin nombre» (como Gestión en la web)
export const nombreVisible = (o: {
	nombre: string | null
	activo: { titulo: string } | null
}): { texto: string; tieneNombre: boolean } => {
	if (o.nombre !== null && o.nombre.trim() !== '') return { texto: o.nombre, tieneNombre: true }
	if (o.activo !== null && o.activo.titulo.trim() !== '')
		return { texto: `Ocupa de ${tituloCorto(o.activo.titulo)}`, tieneNombre: false }
	return { texto: 'Ocupa sin nombre', tieneNombre: false }
}

// «Calle Mayor 3 · Getafe» (dirección · municipio, como la web)
export const lineaDireccion = (a: { direccion: string | null; ciudad: string | null }): string | null => {
	const partes = [a.direccion, a.ciudad].filter((p): p is string => p !== null && p.trim() !== '')
	return partes.length === 0 ? null : partes.join(' · ')
}
