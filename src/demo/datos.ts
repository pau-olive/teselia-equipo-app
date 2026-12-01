// invented data for demo mode. Every person, phone, email, address and price here is fictitious:
// phones use the 555 range (not assigned in Spain) and emails the reserved example.com domain.
import type { ClienteDetalleMovil, ClienteResumenMovil } from '@/api/clientes'
import type { EventoAgenda } from '@/api/calendario'
import type { CampoInvestigacion, InvestigacionResumen } from '@/api/investigacion'
import type { NotificacionMovil } from '@/api/notificaciones'
import type { IncidenciaDetalle } from '@/api/soporte'
import type { ActivoDetalle, Tarea, Yo } from '@/api/tipos'

const DIA = 86_400_000

const dos = (n: number): string => String(n).padStart(2, '0')

// YYYY-MM-DD of today + n days (device clock)
export const diaRelativo = (n: number): string => {
	const d = new Date(Date.now() + n * DIA)
	return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

// iso with time for today + n days at hh:mm (local wall clock)
export const horaRelativa = (n: number, hh: number, mm = 0): string => {
	const d = new Date(Date.now() + n * DIA)
	d.setHours(hh, mm, 0, 0)
	return d.toISOString()
}

const haceHoras = (h: number): string => new Date(Date.now() - h * 3_600_000).toISOString()

// simple svg illustration of a building, used as the "photo" of each demo asset
const foto = (cielo: string, fachada: string, plantas: number, variante = 0): string => {
	const ventanas: string[] = []
	const alto = 40 + plantas * 34
	const y0 = 300 - alto
	for (let p = 0; p < plantas; p++) {
		for (let v = 0; v < 4; v++) {
			const x = 128 + v * 40
			const y = y0 + 18 + p * 34
			const luz = (p + v + variante) % 3 === 0 ? '#FDE68A' : '#E0F2FE'
			ventanas.push(`<rect x="${x}" y="${y}" width="22" height="20" rx="2" fill="${luz}"/>`)
		}
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cielo}"/><stop offset="1" stop-color="#F8FAFC"/></linearGradient></defs>
<rect width="400" height="300" fill="url(#c)"/>
<circle cx="${320 - variante * 30}" cy="60" r="26" fill="#FEF3C7" opacity="0.9"/>
<rect x="30" y="200" width="70" height="100" fill="#CBD5E1"/><rect x="300" y="170" width="80" height="130" fill="#CBD5E1"/>
<rect x="110" y="${y0}" width="180" height="${alto}" fill="${fachada}"/>
${ventanas.join('')}
<rect x="185" y="262" width="30" height="38" fill="#334155"/>
<rect x="0" y="292" width="400" height="8" fill="#94A3B8"/>
</svg>`
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const YO: Yo = {
	id: 'u-demo',
	email: 'demo@example.com',
	nombre: 'Marina Soler',
	rol: 'Comercial',
	avatarUrl: null,
}

const GESTORES = ['Marina Soler', 'Tomás Rey', 'Inés Varela']

type ClienteSemilla = {
	nombre: string
	fase: string
	faseCodigo: string
	gestor: number
	horas: number
	origen: string
	activos: string[]
}

const SEMILLAS: ClienteSemilla[] = [
	{ nombre: 'Javier Molina Castro', fase: 'En conversación', faseCodigo: 'en_conversacion', gestor: 0, horas: 2, origen: 'Formulario web', activos: ['a1', 'a3'] },
	{ nombre: 'Lucía Fernández Gil', fase: 'Oferta', faseCodigo: 'oferta', gestor: 0, horas: 5, origen: 'Llamada entrante', activos: ['a2'] },
	{ nombre: 'Sergio Navas Prado', fase: 'Nuevo', faseCodigo: 'nuevo', gestor: 0, horas: 9, origen: 'Portal inmobiliario', activos: ['a4'] },
	{ nombre: 'Elena Prieto Sanz', fase: 'Cualificado', faseCodigo: 'cualificado', gestor: 1, horas: 20, origen: 'Recomendación', activos: ['a5'] },
	{ nombre: 'Raúl Campos Ibáñez', fase: 'Reservado (arras)', faseCodigo: 'reservado_arras', gestor: 0, horas: 26, origen: 'Formulario web', activos: ['a6'] },
	{ nombre: 'Nuria Vidal Roca', fase: 'En seguimiento', faseCodigo: 'en_seguimiento', gestor: 2, horas: 30, origen: 'Feria', activos: ['a1'] },
	{ nombre: 'Óscar Herrero Luna', fase: 'Vendido', faseCodigo: 'vendido', gestor: 1, horas: 50, origen: 'Formulario web', activos: ['a7'] },
	{ nombre: 'Carmen Lozano Peña', fase: 'Videollamada', faseCodigo: 'videollamada', gestor: 0, horas: 72, origen: 'Boletín', activos: ['a8'] },
	{ nombre: 'Diego Santos Mora', fase: 'Contrato enviado', faseCodigo: 'contrato_enviado', gestor: 0, horas: 80, origen: 'Llamada entrante', activos: ['a2', 'a5'] },
	{ nombre: 'Irene Gallego Ruiz', fase: 'Caído', faseCodigo: 'caido', gestor: 2, horas: 120, origen: 'Portal inmobiliario', activos: ['a3'] },
	{ nombre: 'Hugo Romero Vega', fase: 'Nuevo', faseCodigo: 'nuevo', gestor: 1, horas: 140, origen: 'Formulario web', activos: ['a4'] },
	{ nombre: 'Paula Ortega Rivas', fase: 'En conversación', faseCodigo: 'en_conversacion', gestor: 0, horas: 160, origen: 'Recomendación', activos: ['a6'] },
	{ nombre: 'Andrés Cano Méndez', fase: 'Cualificado', faseCodigo: 'cualificado', gestor: 0, horas: 200, origen: 'Feria', activos: ['a7'] },
	{ nombre: 'Silvia Marín Duran', fase: 'En seguimiento', faseCodigo: 'en_seguimiento', gestor: 1, horas: 260, origen: 'Boletín', activos: ['a8'] },
]

const telefono = (i: number): string => `+34 555 0${dos(10 + i)} ${dos(20 + i * 3)}${i % 10}`
const correo = (nombre: string): string =>
	`${nombre
		.split(' ')[0]
		?.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')}.${nombre
		.split(' ')[1]
		?.toLowerCase()
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')}@example.com`

export const CLIENTES: ClienteResumenMovil[] = SEMILLAS.map((s, i) => ({
	id: `c${i + 1}`,
	nombre: s.nombre,
	telefono: telefono(i),
	email: correo(s.nombre),
	fase: s.fase,
	faseCodigo: s.faseCodigo,
	gestor: GESTORES[s.gestor] ?? null,
	ultimaActividad: haceHoras(s.horas),
}))

export const ACTIVOS: ActivoDetalle[] = [
	{
		id: 'a1',
		titulo: 'Piso de 3 dormitorios con terraza',
		descripcion: 'Piso exterior en tercera planta con ascensor, terraza de 12 m² y plaza de garaje. Edificio de 2004 con piscina comunitaria.',
		direccion: 'Calle de los Almendros 14, 3.º B',
		ciudad: 'Valdeluz',
		provincia: 'Guadalajara',
		precio: 168000,
		tipo: 'Piso',
		superficie: 96,
		habitaciones: 3,
		fotos: [foto('#BAE6FD', '#F1F5F9', 6), foto('#C7D2FE', '#E2E8F0', 6, 1), foto('#FDE68A', '#F8FAFC', 6, 2)],
		urlWeb: null,
	},
	{
		id: 'a2',
		titulo: 'Local comercial a pie de calle',
		descripcion: 'Local diáfano con escaparate de 8 metros, salida de humos y baño adaptado. Ideal para hostelería o comercio.',
		direccion: 'Avenida del Parque 87, bajo',
		ciudad: 'Torreblanca del Río',
		provincia: 'Sevilla',
		precio: 124500,
		tipo: 'Local',
		superficie: 140,
		habitaciones: null,
		fotos: [foto('#FBCFE8', '#FEF3C7', 2), foto('#BAE6FD', '#FEF3C7', 2, 1)],
		urlWeb: null,
	},
	{
		id: 'a3',
		titulo: 'Ático con vistas al mar',
		descripcion: 'Ático de dos dormitorios con terraza panorámica, cocina reformada y trastero.',
		direccion: 'Paseo Marítimo de Levante 5, ático',
		ciudad: 'Cala Serena',
		provincia: 'Alicante',
		precio: 289000,
		tipo: 'Ático',
		superficie: 78,
		habitaciones: 2,
		fotos: [foto('#A5F3FC', '#FFFFFF', 7, 2), foto('#BAE6FD', '#F1F5F9', 7)],
		urlWeb: null,
	},
	{
		id: 'a4',
		titulo: 'Casa adosada con jardín',
		descripcion: 'Adosada de dos plantas con jardín privado de 60 m², barbacoa y garaje para dos coches.',
		direccion: 'Calle Encina 22',
		ciudad: 'Villanueva del Prado',
		provincia: 'Valladolid',
		precio: 214000,
		tipo: 'Casa',
		superficie: 155,
		habitaciones: 4,
		fotos: [foto('#BBF7D0', '#FEF9C3', 3, 1), foto('#BAE6FD', '#FEF9C3', 3)],
		urlWeb: null,
	},
	{
		id: 'a5',
		titulo: 'Estudio reformado cerca del centro',
		descripcion: 'Estudio luminoso totalmente reformado, amueblado y listo para alquilar.',
		direccion: 'Calle Mayor 41, 1.º C',
		ciudad: 'Puertollano Alto',
		provincia: 'Ciudad Real',
		precio: 59000,
		tipo: 'Estudio',
		superficie: 38,
		habitaciones: 1,
		fotos: [foto('#E9D5FF', '#F1F5F9', 4)],
		urlWeb: null,
	},
	{
		id: 'a6',
		titulo: 'Nave industrial con oficinas',
		descripcion: 'Nave de 600 m² con oficinas en altillo, muelle de carga y parcela vallada.',
		direccion: 'Polígono Los Olivos, parcela 18',
		ciudad: 'San Martín de la Vega Baja',
		provincia: 'Toledo',
		precio: 395000,
		tipo: 'Nave',
		superficie: 600,
		habitaciones: null,
		fotos: [foto('#E2E8F0', '#CBD5E1', 2, 2)],
		urlWeb: null,
	},
	{
		id: 'a7',
		titulo: 'Dúplex en urbanización con piscina',
		descripcion: 'Dúplex de tres dormitorios con buhardilla, dos baños y acceso a zonas comunes.',
		direccion: 'Urbanización Mirasol, bloque 4, 2.º A',
		ciudad: 'Benicalm',
		provincia: 'Castellón',
		precio: 176000,
		tipo: 'Dúplex',
		superficie: 112,
		habitaciones: 3,
		fotos: [foto('#BAE6FD', '#FFEDD5', 5, 1)],
		urlWeb: null,
	},
	{
		id: 'a8',
		titulo: 'Piso para reformar en casco antiguo',
		descripcion: 'Piso de 1960 con techos altos y balcones, para reformar por completo. Buena rentabilidad estimada.',
		direccion: 'Calle del Horno 3, 2.º',
		ciudad: 'Zarzalejo de Arriba',
		provincia: 'Zaragoza',
		precio: 72000,
		tipo: 'Piso',
		superficie: 84,
		habitaciones: 3,
		fotos: [foto('#FED7AA', '#F5F5F4', 4, 2)],
		urlWeb: null,
	},
]

export const detalleCliente = (id: string): ClienteDetalleMovil | null => {
	const i = CLIENTES.findIndex(c => c.id === id)
	const c = CLIENTES[i]
	const s = SEMILLAS[i]
	if (c === undefined || s === undefined) return null
	return {
		id: c.id,
		nombre: c.nombre,
		telefono: c.telefono,
		email: c.email,
		fase: c.fase,
		faseCodigo: c.faseCodigo,
		gestor: c.gestor,
		origen: s.origen,
		notas: [
			{ id: `${c.id}-n1`, texto: 'Busca inversión para alquilar. Prefiere zonas con buena conexión de transporte.', autor: c.gestor, fecha: haceHoras(s.horas + 4) },
			{ id: `${c.id}-n2`, texto: 'Pide que le llamemos por la tarde, a partir de las 17:00.', autor: c.gestor, fecha: haceHoras(s.horas + 30) },
		],
		actividad: [
			{ id: `${c.id}-x1`, tipo: 'call', texto: 'Llamada de 6 min', detalle: 'Contestó: quiere ver el dossier del activo.', fecha: haceHoras(s.horas) },
			{ id: `${c.id}-x2`, tipo: 'whatsapp', texto: 'WhatsApp enviado', detalle: 'Ficha del activo y enlace para elegir hora.', fecha: haceHoras(s.horas + 3) },
			{ id: `${c.id}-x3`, tipo: 'status', texto: `Fase: ${c.fase ?? ''}`, detalle: null, fecha: haceHoras(s.horas + 26) },
			{ id: `${c.id}-x4`, tipo: 'created', texto: `Alta desde ${s.origen}`, detalle: null, fecha: haceHoras(s.horas + 72) },
		],
		activos: s.activos
			.map(a => ACTIVOS.find(x => x.id === a))
			.filter((a): a is ActivoDetalle => a !== undefined)
			.map(a => ({ id: a.id, titulo: a.titulo })),
	}
}

export const tareasIniciales = (): Tarea[] => [
	{ id: 't1', titulo: 'Llamar para confirmar la visita', descripcion: 'Confirmar hora y mandar ubicación por WhatsApp.', vence: horaRelativa(0, 11, 30), hecha: false, clienteId: 'c1', clienteNombre: 'Javier Molina Castro' },
	{ id: 't2', titulo: 'Enviar contraoferta', descripcion: 'El propietario acepta bajar un 3 %.', vence: diaRelativo(0), hecha: false, clienteId: 'c2', clienteNombre: 'Lucía Fernández Gil' },
	{ id: 't3', titulo: 'Pedir nota simple del local', descripcion: null, vence: diaRelativo(-1), hecha: false, clienteId: 'c9', clienteNombre: 'Diego Santos Mora' },
	{ id: 't4', titulo: 'Preparar dossier de rentabilidad', descripcion: 'Comparar con alquileres de la zona.', vence: diaRelativo(1), hecha: false, clienteId: 'c4', clienteNombre: 'Elena Prieto Sanz' },
	{ id: 't5', titulo: 'Revisar documentación de arras', descripcion: null, vence: diaRelativo(2), hecha: false, clienteId: 'c5', clienteNombre: 'Raúl Campos Ibáñez' },
	{ id: 't6', titulo: 'Actualizar fotos del ático', descripcion: null, vence: diaRelativo(4), hecha: false, clienteId: null, clienteNombre: null },
	{ id: 't7', titulo: 'Primera llamada a nuevo contacto', descripcion: null, vence: null, hecha: false, clienteId: 'c3', clienteNombre: 'Sergio Navas Prado' },
	{ id: 't8', titulo: 'Mandar resumen de la videollamada', descripcion: null, vence: diaRelativo(-2), hecha: true, clienteId: 'c8', clienteNombre: 'Carmen Lozano Peña' },
	{ id: 't9', titulo: 'Firmar hoja de visita', descripcion: null, vence: diaRelativo(-3), hecha: true, clienteId: 'c7', clienteNombre: 'Óscar Herrero Luna' },
]

export const agenda = (): EventoAgenda[] => {
	const lista: EventoAgenda[] = []
	const plantilla: { d: number; h: number; m: number; tipo: EventoAgenda['tipo']; titulo: string; c: number | null; dur: number }[] = [
		{ d: 0, h: 9, m: 30, tipo: 'llamada', titulo: 'Llamada de seguimiento', c: 0, dur: 15 },
		{ d: 0, h: 11, m: 0, tipo: 'visita', titulo: 'Visita al piso de Valdeluz', c: 0, dur: 60 },
		{ d: 0, h: 16, m: 30, tipo: 'llamada', titulo: 'Negociar oferta', c: 1, dur: 30 },
		{ d: 0, h: 18, m: 0, tipo: 'evento', titulo: 'Reunión semanal del equipo', c: null, dur: 45 },
		{ d: 1, h: 10, m: 0, tipo: 'visita', titulo: 'Visita al local comercial', c: 8, dur: 45 },
		{ d: 1, h: 12, m: 30, tipo: 'llamada', titulo: 'Presentar dossier', c: 3, dur: 20 },
		{ d: 2, h: 9, m: 0, tipo: 'tarea', titulo: 'Revisar documentación de arras', c: 4, dur: 30 },
		{ d: 2, h: 17, m: 0, tipo: 'llamada', titulo: 'Primera llamada', c: 2, dur: 15 },
		{ d: 3, h: 11, m: 30, tipo: 'visita', titulo: 'Visita a la casa adosada', c: 10, dur: 60 },
		{ d: 4, h: 13, m: 0, tipo: 'evento', titulo: 'Formación de producto', c: null, dur: 60 },
		{ d: 6, h: 10, m: 0, tipo: 'visita', titulo: 'Visita al dúplex', c: 12, dur: 60 },
		{ d: 8, h: 16, m: 0, tipo: 'llamada', titulo: 'Seguimiento posventa', c: 6, dur: 15 },
		{ d: -1, h: 10, m: 0, tipo: 'llamada', titulo: 'Llamada de cualificación', c: 11, dur: 20 },
		{ d: -2, h: 12, m: 0, tipo: 'visita', titulo: 'Visita al estudio', c: 3, dur: 45 },
	]
	plantilla.forEach((p, i) => {
		const cliente = p.c === null ? undefined : CLIENTES[p.c]
		const inicio = horaRelativa(p.d, p.h, p.m)
		lista.push({
			id: `e${i + 1}`,
			titulo: p.titulo,
			inicio,
			fin: new Date(new Date(inicio).getTime() + p.dur * 60_000).toISOString(),
			tipo: p.tipo,
			clienteId: cliente?.id ?? null,
			clienteNombre: cliente?.nombre ?? null,
		})
	})
	lista.push({ id: 'e-dia', titulo: 'Entrega de llaves', inicio: diaRelativo(5), fin: null, tipo: 'evento', clienteId: 'c7', clienteNombre: 'Óscar Herrero Luna', todoElDia: true })
	return lista
}

export const notificacionesIniciales = (): NotificacionMovil[] => [
	{ id: 'n1', titulo: 'Nuevo cliente asignado', texto: 'Sergio Navas Prado ha pedido información de la casa adosada.', fecha: haceHoras(1), leida: false, enlace: null, clienteId: 'c3', tipo: 'lead_assigned' },
	{ id: 'n2', titulo: 'Tarea para hoy', texto: 'Enviar contraoferta a Lucía Fernández Gil.', fecha: haceHoras(3), leida: false, enlace: null, clienteId: 'c2', tipo: 'task_due_soon' },
	{ id: 'n3', titulo: 'Oferta recibida', texto: 'Nueva oferta por el local comercial de Torreblanca del Río.', fecha: haceHoras(7), leida: false, enlace: null, clienteId: 'c9', tipo: 'asset_offer' },
	{ id: 'n4', titulo: 'Preferencias completadas', texto: 'Elena Prieto Sanz ha rellenado sus preferencias de inversión.', fecha: haceHoras(26), leida: true, enlace: null, clienteId: 'c4', tipo: 'preferences_completed' },
	{ id: 'n5', titulo: 'Disponibilidad confirmada', texto: 'Carmen Lozano Peña ha elegido hora para la videollamada.', fecha: haceHoras(50), leida: true, enlace: null, clienteId: 'c8', tipo: 'availability_confirmed' },
	{ id: 'n6', titulo: 'Incidencia resuelta', texto: 'Tu consulta sobre la sincronización del calendario está resuelta.', fecha: haceHoras(80), leida: true, enlace: null, clienteId: null, tipo: 'soporte_resuelta' },
]

export const incidenciasIniciales = (): IncidenciaDetalle[] => [
	{
		id: 's1',
		asunto: 'No me aparecen las visitas de mañana',
		estado: 'en_curso',
		estadoTexto: 'En curso',
		asignadoA: 'Equipo de soporte',
		creadoPor: YO.nombre,
		mia: true,
		mensajes: [
			{ id: 's1m1', autor: YO.nombre, texto: 'Desde esta mañana no veo en el calendario las visitas que tengo mañana.', fecha: haceHoras(5), mio: true },
			{ id: 's1m2', autor: 'Equipo de soporte', texto: 'Gracias por avisar. Lo estamos mirando; ¿puedes tirar hacia abajo en el calendario para recargar?', fecha: haceHoras(4), mio: false },
			{ id: 's1m3', autor: YO.nombre, texto: 'Hecho, ya salen dos de las tres.', fecha: haceHoras(3), mio: true },
		],
	},
	{
		id: 's2',
		asunto: 'Cambiar el teléfono de un cliente',
		estado: 'resuelta',
		estadoTexto: 'Resuelta',
		asignadoA: 'Equipo de soporte',
		creadoPor: YO.nombre,
		mia: true,
		mensajes: [
			{ id: 's2m1', autor: YO.nombre, texto: 'Un cliente tiene el teléfono duplicado, ¿lo podéis unificar?', fecha: haceHoras(72), mio: true },
			{ id: 's2m2', autor: 'Equipo de soporte', texto: 'Listo, ya está unificado.', fecha: haceHoras(70), mio: false },
		],
	},
]

export const INVESTIGACIONES: (InvestigacionResumen & { hecha: boolean })[] = [
	{ activoId: 'a8', titulo: ACTIVOS[7]?.titulo ?? '', direccion: ACTIVOS[7]?.direccion ?? null, ciudad: ACTIVOS[7]?.ciudad ?? null, fotoUrl: ACTIVOS[7]?.fotos[0] ?? null, programadaPara: horaRelativa(0, 12, 0), estado: 'pendiente', asignadoA: YO.nombre, hecha: false },
	{ activoId: 'a5', titulo: ACTIVOS[4]?.titulo ?? '', direccion: ACTIVOS[4]?.direccion ?? null, ciudad: ACTIVOS[4]?.ciudad ?? null, fotoUrl: ACTIVOS[4]?.fotos[0] ?? null, programadaPara: horaRelativa(-2, 10, 0), estado: 'pendiente', asignadoA: YO.nombre, hecha: false },
	{ activoId: 'a6', titulo: ACTIVOS[5]?.titulo ?? '', direccion: ACTIVOS[5]?.direccion ?? null, ciudad: ACTIVOS[5]?.ciudad ?? null, fotoUrl: ACTIVOS[5]?.fotos[0] ?? null, programadaPara: horaRelativa(3, 9, 30), estado: 'pendiente', asignadoA: 'Tomás Rey', hecha: false },
	{ activoId: 'a2', titulo: ACTIVOS[1]?.titulo ?? '', direccion: ACTIVOS[1]?.direccion ?? null, ciudad: ACTIVOS[1]?.ciudad ?? null, fotoUrl: ACTIVOS[1]?.fotos[0] ?? null, programadaPara: horaRelativa(-6, 11, 0), estado: 'hecha', asignadoA: YO.nombre, hecha: true },
]

export const camposInvestigacion = (): CampoInvestigacion[] => [
	{ clave: 'visitado', etiqueta: '¿Se ha visitado?', tipo: 'sino', valor: true, grupo: 'Visita' },
	{ clave: 'fechaVisita', etiqueta: 'Fecha de la visita', tipo: 'fecha', valor: diaRelativo(0), grupo: 'Visita' },
	{ clave: 'estadoExterior', etiqueta: 'Estado exterior', tipo: 'opcion', opciones: [{ valor: 'bueno', etiqueta: 'Bueno' }, { valor: 'regular', etiqueta: 'Regular' }, { valor: 'malo', etiqueta: 'Malo' }], valor: 'regular', grupo: 'Estado' },
	{ clave: 'ocupado', etiqueta: '¿Está ocupado?', tipo: 'opcion', opciones: [{ valor: 'no', etiqueta: 'Libre' }, { valor: 'si', etiqueta: 'Ocupado' }, { valor: 'nose', etiqueta: 'No se sabe' }], valor: 'nose', grupo: 'Ocupación' },
	{ clave: 'buzones', etiqueta: 'Nombre en el buzón', tipo: 'texto', valor: null, grupo: 'Ocupación' },
	{ clave: 'vecinos', etiqueta: 'Lo que cuentan los vecinos', tipo: 'textoLargo', valor: 'El portero comenta que lleva meses sin movimiento.', grupo: 'Ocupación' },
	{ clave: 'reforma', etiqueta: 'Reforma estimada (€)', tipo: 'numero', valor: 18000, grupo: 'Estado' },
]
