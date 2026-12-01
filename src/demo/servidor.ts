// demo mode backend: answers every /api/movil/** call in memory with the invented data of
// src/demo/datos.ts. Changes (tasks done, notes, read notifications, support messages…) live until
// the app is reloaded. The shapes follow src/api/*; anything unknown answers { ok: true }.
import {
	ACTIVOS,
	CLIENTES,
	INVESTIGACIONES,
	YO,
	agenda,
	camposInvestigacion,
	detalleCliente,
	diaRelativo,
	horaRelativa,
	incidenciasIniciales,
	notificacionesIniciales,
	tareasIniciales,
} from '@/demo/datos'

import type { ClienteDetalleMovil } from '@/api/clientes'
import type { RevisionLlamada } from '@/api/revision'
import type { Tarea } from '@/api/tipos'

type Metodo = 'GET' | 'POST' | 'PATCH' | 'DELETE'
type Query = Record<string, string | number | boolean | null | undefined>
type Crudo = Record<string, unknown>

export class ErrorDemo extends Error {
	readonly status: number
	constructor(status: number, mensaje: string) {
		super(mensaje)
		this.status = status
	}
}

// in-memory state
let tareas: Tarea[] = tareasIniciales()
const notificaciones = notificacionesIniciales()
const incidencias = incidenciasIniciales()
const notasExtra: Record<string, ClienteDetalleMovil['notas']> = {}
let secuencia = 100
const nuevoId = (prefijo: string): string => `${prefijo}${++secuencia}`

const pagina = <T>(items: T[], q: Query): { items: T[]; total: number } => {
	const offset = Number(q.offset ?? 0)
	const limit = Number(q.limit ?? 20)
	return { items: items.slice(offset, offset + limit), total: items.length }
}

const busca = (texto: string, q: Query): boolean => {
	const termino = String(q.q ?? '').trim().toLowerCase()
	return termino === '' || texto.toLowerCase().includes(termino)
}

const FASES_OCUPA = [
	{ valor: 'visitado', etiqueta: 'Visitado', color: '#0DA2E7' },
	{ valor: 'papel_entregado', etiqueta: 'Papel entregado', color: '#895AF6' },
	{ valor: 'contacto_externo', etiqueta: 'Contacto externo', color: '#F59F0A' },
	{ valor: 'contacto_ocupa', etiqueta: 'Contacto ocupa', color: '#F97415' },
	{ valor: 'visitado_dentro', etiqueta: 'Visitado por dentro', color: '#0F7B4E' },
]

type OcupaDemo = {
	id: string
	nombre: string | null
	telefono: string | null
	email: string | null
	fase: string
	activoId: string
	numOcupantes: number | null
	notas: string | null
	dias: number
}

const ocupas: OcupaDemo[] = [
	{ id: 'o1', nombre: null, telefono: null, email: null, fase: 'visitado', activoId: 'a8', numOcupantes: 2, notas: 'Persianas bajadas, luz encendida por la noche.', dias: 2 },
	{ id: 'o2', nombre: 'Familia del 2.º', telefono: '+34 555 090 112', email: null, fase: 'papel_entregado', activoId: 'a5', numOcupantes: 3, notas: 'Se les dejó la carta con el teléfono de contacto.', dias: 9 },
	{ id: 'o3', nombre: null, telefono: null, email: null, fase: 'contacto_externo', activoId: 'a6', numOcupantes: null, notas: 'Un vecino dice que está vacía desde verano.', dias: 15 },
]
const marcas: Record<string, { estado: string; marcadoAt: string | null }[]> = {
	a8: [{ estado: 'ocupa_visitado', marcadoAt: diaRelativo(-2) }],
	a5: [
		{ estado: 'ocupa_visitado', marcadoAt: diaRelativo(-12) },
		{ estado: 'papel_entregado', marcadoAt: diaRelativo(-9) },
	],
	a6: [{ estado: 'contacto_externo', marcadoAt: diaRelativo(-15) }],
}

const COORDS: Record<string, [number, number]> = {
	a8: [41.6488, -0.8891],
	a5: [38.6869, -4.1084],
	a6: [40.0, -3.9],
	a1: [40.62, -3.16],
}

const ocupaCrudo = (o: OcupaDemo) => {
	const a = ACTIVOS.find(x => x.id === o.activoId)
	const fase = FASES_OCUPA.find(f => f.valor === o.fase)
	return {
		id: o.id,
		nombre: o.nombre,
		telefono: o.telefono,
		email: o.email,
		fase: o.fase,
		faseEtiqueta: fase?.etiqueta ?? o.fase,
		faseColor: fase?.color ?? null,
		faseAt: diaRelativo(-o.dias),
		activo: a === undefined ? null : { id: a.id, titulo: a.titulo, direccion: a.direccion, ciudad: a.ciudad, fotoUrl: a.fotos[0] ?? null },
		ultimaActividad: diaRelativo(-o.dias),
		createdAt: diaRelativo(-o.dias - 3),
		numOcupantes: o.numOcupantes,
		notas: o.notas,
		marcasActivo: marcas[o.activoId] ?? [],
		historial: [{ fase: o.fase, faseEtiqueta: fase?.etiqueta ?? o.fase, changedAt: diaRelativo(-o.dias) }],
	}
}

const revisiones = (): RevisionLlamada[] => [
	{
		llamadaId: 'l1',
		clienteId: 'c1',
		clienteNombre: CLIENTES[0]?.nombre ?? null,
		fecha: horaRelativa(0, 9, 40),
		estado: 'lista',
		transcripcion:
			'Comercial: Hola, te llamo por el piso de Valdeluz que viste en la web.\nCliente: Sí, me interesa para alquilarlo. ¿Tiene garaje?\nComercial: Sí, con plaza incluida. ¿Qué presupuesto manejas?\nCliente: Unos 170.000, y tengo la mitad ahorrada.\nComercial: Perfecto. ¿Te va bien verlo el jueves por la mañana?\nCliente: El jueves a las once me viene bien.',
		propuesta: {
			resumen: ['Interesado en el piso de Valdeluz para alquilar.', 'Presupuesto de unos 170.000 €, con la mitad ahorrada.', 'Quiere visitarlo el jueves a las 11:00.'],
			queBusca: 'Piso para inversión en alquiler con garaje',
			presupuesto: 170000,
			capital: 85000,
			experiencia: 'Primera inversión',
			zonas: ['Guadalajara'],
			dudas: 'Gastos de comunidad',
			financiacion: 'si',
			siguientePaso: 'Visita el jueves a las 11:00',
		},
		tareas: [{ titulo: 'Visita al piso de Valdeluz', vence: diaRelativo(3), descripcion: 'Llevar nota simple y gastos de comunidad.', cita: 'El jueves a las once me viene bien.', hora: '11:00' }],
		envios: [{ tipo: 'informe', activo: 'a1', cita: '¿Tiene garaje?' }],
		puntuacion: {
			nota: 8,
			criterios: [
				{ clave: 'escucha', etiqueta: 'Escucha', nota: 8 },
				{ clave: 'cualificacion', etiqueta: 'Cualificación', nota: 9 },
				{ clave: 'cierre', etiqueta: 'Siguiente paso claro', nota: 8 },
			],
			bien: ['Preguntó el presupuesto pronto', 'Cerró fecha de visita'],
			mejorar: ['Confirmar si necesita financiación'],
		},
		corta: false,
		resultadoAuto: 'contesto',
		activos: [{ id: 'a1', titulo: ACTIVOS[0]?.titulo ?? '' }],
		iaFallo: false,
		error: null,
	},
	{
		llamadaId: 'l2',
		clienteId: 'c3',
		clienteNombre: CLIENTES[2]?.nombre ?? null,
		fecha: horaRelativa(-1, 17, 5),
		estado: 'transcribiendo',
		transcripcion: null,
		propuesta: null,
		tareas: [],
		iaFallo: false,
		error: null,
	},
]

const practicas = () => {
	const semana = [-4, -3, -2, -1, 0].map(n => ({
		fecha: diaRelativo(n),
		previstas: 5,
		apuntadas: n === 0 ? 0 : n === -2 ? 4 : 5,
		validado: n < -2,
		ausencia: null,
	}))
	return {
		esPracticante: true,
		horario: { inicio: '09:00', fin: '14:00', descripcion: 'De lunes a viernes, por la mañana', horasSemana: 25 },
		progreso: { objetivo: 300, hechas: 182, validadas: 160, pendientes: 22, perdidas: 1, porcentaje: 61, finPrevisto: diaRelativo(40) },
		hoy: { fecha: diaRelativo(0), previstas: 5, apuntadas: 0, validado: false },
		semana,
	}
}

const OPCIONES_LLAMADA = {
	titulo: '¿Cómo ha ido la llamada?',
	ayuda: '«No contestó» le envía un WhatsApp con un enlace para elegir hora.',
	cancelar: 'Ahora no',
	nota: { etiqueta: 'Nota', placeholder: 'Lo más importante de la llamada' },
	asignarTarea: 'Crear tarea',
	resultados: [
		{ valor: 'contesto', etiqueta: 'Contestó', enviaEnlace: false },
		{ valor: 'no_contesto', etiqueta: 'No contestó', enviaEnlace: true },
	],
	guion: {
		titulo: 'Guion de la primera llamada',
		intro: 'Marca lo que te haya dicho el cliente.',
		preguntas: [
			{ clave: 'objetivo', paso: '1', pregunta: '¿Para qué busca el inmueble?', ayuda: null, opciones: [{ valor: 'vivir', etiqueta: 'Para vivir' }, { valor: 'invertir', etiqueta: 'Para invertir' }] },
			{ clave: 'financiacion', paso: '2', pregunta: '¿Necesita financiación?', ayuda: null, opciones: [{ valor: 'si', etiqueta: 'Sí' }, { valor: 'no', etiqueta: 'No' }] },
		],
	},
}

const NO_DEMO = 'No disponible en modo demo.'

export const responderDemo = async (metodo: Metodo, ruta: string, query: Query = {}, cuerpo?: unknown): Promise<unknown> => {
	// a small delay so loading states are visible, as with a real network
	await new Promise(r => setTimeout(r, 180))
	const partes = ruta.replace(/^\/api\/movil\/?/, '').split('/').map(decodeURIComponent)
	const [recurso, id, sub] = partes
	const c = (cuerpo ?? {}) as Crudo

	switch (recurso) {
		case 'yo':
			return YO

		case 'clientes': {
			if (id === undefined) {
				const lista = CLIENTES.filter(x => busca(`${x.nombre} ${x.telefono ?? ''}`, query)).filter(
					x => !query.mios || x.gestor === YO.nombre,
				)
				const res = pagina(lista, query)
				return { ...res, siguienteOffset: Number(query.offset ?? 0) + res.items.length }
			}
			if (sub === 'notas' && metodo === 'POST') {
				const nota = { id: nuevoId('n'), texto: String(c.texto ?? ''), autor: YO.nombre, fecha: new Date().toISOString() }
				notasExtra[id] = [nota, ...(notasExtra[id] ?? [])]
				return { ok: true, id: nota.id }
			}
			const det = detalleCliente(id)
			if (det === null) throw new ErrorDemo(404, 'No se ha encontrado.')
			return { ...det, notas: [...(notasExtra[id] ?? []), ...det.notas] }
		}

		case 'activos': {
			if (id === undefined) {
				const lista = ACTIVOS.filter(a => busca(`${a.titulo} ${a.ciudad ?? ''} ${a.provincia ?? ''}`, query)).map(a => ({
					id: a.id,
					titulo: a.titulo,
					ciudad: a.ciudad,
					provincia: a.provincia,
					precio: a.precio,
					tipo: a.tipo,
					fotoUrl: a.fotos[0] ?? null,
				}))
				return pagina(lista, query)
			}
			const a = ACTIVOS.find(x => x.id === id)
			if (a === undefined) throw new ErrorDemo(404, 'No se ha encontrado.')
			return a
		}

		case 'tareas': {
			if (id === undefined && metodo === 'POST') {
				const cliente = CLIENTES.find(x => x.id === c.clienteId)
				const t: Tarea = {
					id: nuevoId('t'),
					titulo: String(c.titulo ?? 'Tarea'),
					descripcion: typeof c.descripcion === 'string' ? c.descripcion : null,
					vence: typeof c.vence === 'string' ? c.vence : null,
					hecha: false,
					clienteId: cliente?.id ?? null,
					clienteNombre: cliente?.nombre ?? null,
				}
				tareas = [t, ...tareas]
				return { ok: true, id: t.id }
			}
			if (id !== undefined && metodo === 'PATCH') {
				tareas = tareas.map(t => (t.id === id ? ({ ...t, ...c } as Tarea) : t))
				return { ok: true }
			}
			const lista = tareas.filter(t => (query.estado === 'hechas' ? t.hecha : query.estado === 'pendientes' ? !t.hecha : true))
			return pagina(lista, { ...query, limit: query.limit ?? 100 })
		}

		case 'calendario': {
			const desde = String(query.desde ?? '0000')
			const hasta = String(query.hasta ?? '9999')
			const items = agenda().filter(e => {
				const d = new Date(e.inicio)
				const dia = e.inicio.length === 10 ? e.inicio : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
				return dia >= desde && dia <= hasta
			})
			return { items, total: items.length }
		}

		case 'notificaciones': {
			if (id === 'leer') {
				const ids = Array.isArray(c.ids) ? (c.ids as string[]) : []
				notificaciones.forEach(n => {
					if (c.todas === true || ids.includes(n.id)) n.leida = true
				})
				return { ok: true }
			}
			return { ...pagina(notificaciones, query), noLeidas: notificaciones.filter(n => !n.leida).length }
		}

		case 'soporte': {
			if (id === undefined && metodo === 'POST') {
				const nueva = {
					id: nuevoId('s'),
					asunto: String(c.asunto ?? 'Consulta'),
					estado: 'abierta',
					estadoTexto: 'Abierta',
					asignadoA: null,
					creadoPor: YO.nombre,
					mia: true,
					mensajes: [{ id: nuevoId('m'), autor: YO.nombre, texto: String(c.mensaje ?? ''), fecha: new Date().toISOString(), mio: true }],
				}
				incidencias.unshift(nueva)
				return { ok: true, id: nueva.id }
			}
			if (id === undefined) {
				return pagina(
					incidencias.map(i => ({
						id: i.id,
						asunto: i.asunto,
						estado: i.estado,
						estadoTexto: i.estadoTexto,
						asignadoA: i.asignadoA,
						creadoPor: i.creadoPor,
						mia: i.mia,
						fecha: i.mensajes[i.mensajes.length - 1]?.fecha ?? new Date().toISOString(),
						ultimoMensaje: i.mensajes[i.mensajes.length - 1]?.texto ?? null,
					})),
					query,
				)
			}
			const inc = incidencias.find(i => i.id === id)
			if (inc === undefined) throw new ErrorDemo(404, 'No se ha encontrado.')
			if (sub === 'mensajes' && metodo === 'POST') {
				inc.mensajes.push({ id: nuevoId('m'), autor: YO.nombre, texto: String(c.texto ?? ''), fecha: new Date().toISOString(), mio: true })
				return { ok: true }
			}
			return inc
		}

		case 'investigacion': {
			if (id === undefined) {
				const hechas = query.estado === 'hechas'
				const lista = INVESTIGACIONES.filter(i => i.hecha === hechas && busca(`${i.titulo} ${i.ciudad ?? ''}`, query))
				return pagina(lista, query)
			}
			if (sub === 'fotos') throw new ErrorDemo(503, NO_DEMO)
			if (sub === 'terminar') {
				const inv = INVESTIGACIONES.find(i => i.activoId === id)
				if (inv !== undefined) {
					inv.hecha = true
					inv.estado = 'hecha'
				}
				return { ok: true }
			}
			if (metodo === 'PATCH') return { ok: true }
			const inv = INVESTIGACIONES.find(i => i.activoId === id)
			const a = ACTIVOS.find(x => x.id === id)
			return {
				campos: camposInvestigacion(),
				fotos: (a?.fotos ?? []).map((url, n) => ({ id: `${id}-f${n}`, url, nota: n === 0 ? 'Fachada' : null })),
				agenda: { programadaPara: inv?.programadaPara ?? null },
				hecha: inv?.hecha ?? false,
				activo: { titulo: a?.titulo ?? null, direccion: a?.direccion ?? null, ciudad: a?.ciudad ?? null },
			}
		}

		case 'ocupas': {
			if (id === undefined && metodo === 'POST') {
				const o: OcupaDemo = {
					id: nuevoId('o'),
					nombre: typeof c.nombre === 'string' && c.nombre !== '' ? c.nombre : null,
					telefono: typeof c.telefono === 'string' && c.telefono !== '' ? c.telefono : null,
					email: typeof c.email === 'string' && c.email !== '' ? c.email : null,
					fase: String(c.fase ?? 'visitado'),
					activoId: typeof c.activoId === 'string' ? c.activoId : 'a1',
					numOcupantes: typeof c.numOcupantes === 'number' ? c.numOcupantes : null,
					notas: typeof c.notas === 'string' ? c.notas : null,
					dias: 0,
				}
				ocupas.unshift(o)
				return { id: o.id }
			}
			if (id === undefined) {
				const lista = ocupas.filter(o => (query.fase ? o.fase === query.fase : true)).map(ocupaCrudo)
				return {
					...pagina(lista, query),
					fases: FASES_OCUPA.map(f => ({ ...f, total: ocupas.filter(o => o.fase === f.valor).length })),
				}
			}
			if (id === 'ruta') {
				const paradas = ['a8', 'a5', 'a6', 'a1'].map((aid, n) => {
					const a = ACTIVOS.find(x => x.id === aid)
					return {
						orden: n + 1,
						activoId: aid,
						titulo: a?.titulo ?? '',
						direccion: a?.direccion ?? null,
						ciudad: a?.ciudad ?? null,
						lat: COORDS[aid]?.[0] ?? null,
						lng: COORDS[aid]?.[1] ?? null,
						fotoUrl: a?.fotos[0] ?? null,
						marcas: marcas[aid] ?? [],
						fase: ocupas.find(o => o.activoId === aid)?.fase ?? null,
					}
				})
				return { ruta: { id: 'r1', nombre: 'Ruta de hoy', fecha: diaRelativo(0), modo: 'coche', estado: 'activa', distanciaM: 48200, duracionS: 3900 }, paradas }
			}
			if (id === 'marcas') {
				const aid = String(c.activoId ?? '')
				const lista = (marcas[aid] ?? []).filter(m => m.estado !== c.marca)
				if (c.marcado === true) lista.push({ estado: String(c.marca), marcadoAt: diaRelativo(0) })
				marcas[aid] = lista
				return { marcas: lista }
			}
			const o = ocupas.find(x => x.id === id)
			if (o === undefined) throw new ErrorDemo(404, 'No se ha encontrado.')
			if (metodo === 'DELETE') {
				ocupas.splice(ocupas.indexOf(o), 1)
				return { ok: true }
			}
			if (metodo === 'PATCH') Object.assign(o, c)
			return ocupaCrudo(o)
		}

		case 'practicas':
			if (id === undefined) return practicas()
			if (id === 'equipo') throw new ErrorDemo(403, 'No tienes permiso para ver esto.')
			return { ok: true }

		case 'llamadas':
			if (id === undefined && metodo === 'GET') return OPCIONES_LLAMADA
			if (id === undefined) return { ok: true, id: nuevoId('l'), enlaceHorarios: null }
			if (id === 'revisiones') {
				const items = revisiones()
				return { items, total: items.length }
			}
			if (sub === 'revision') {
				if (metodo === 'POST') return { ok: true, tareas: 1, envios: [] }
				const r = revisiones().find(x => x.llamadaId === id)
				if (r === undefined) throw new ErrorDemo(404, 'No se ha encontrado.')
				return r
			}
			if (sub === 'grabacion') throw new ErrorDemo(503, NO_DEMO)
			return { ok: true }

		case 'llamar':
		case 'dispositivo':
			throw new ErrorDemo(503, NO_DEMO)

		default:
			return { ok: true }
	}
}
