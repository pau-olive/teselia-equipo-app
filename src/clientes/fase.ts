import type Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps } from 'react'

type Tono = 'neutro' | 'marca' | 'exito' | 'peligro' | 'aviso'
type NombreIcono = ComponentProps<typeof Ionicons>['name']

// color de la píldora de fase según el código crudo del backend (faseCodigo = leads.estado de la web):
// en marcha → azul · cerca del cierre (oferta, contrato, arras…) → ámbar · vendido → verde ·
// caído / vendido por otro → gris
const TONO_FASE: Record<string, Tono> = {
	nuevo: 'marca',
	en_conversacion: 'marca',
	cualificado: 'marca',
	en_seguimiento: 'marca',
	cualificado_gestor: 'marca',
	videollamada: 'marca',
	oferta: 'aviso',
	contrato_enviado: 'aviso',
	pendiente_fondo: 'aviso',
	reservado_arras: 'aviso',
	pbc_documentacion: 'aviso',
	vendido: 'exito',
	vendido_otro: 'neutro',
	caido: 'neutro',
}

export const tonoDeFase = (codigo: string | null | undefined): Tono =>
	codigo === null || codigo === undefined ? 'neutro' : (TONO_FASE[codigo] ?? 'neutro')

// tipos de actividad de la web (LeadActivityKind) → icono y nombre en español
const TIPOS_ACTIVIDAD: Record<string, { icono: NombreIcono; texto: string }> = {
	whatsapp: { icono: 'logo-whatsapp', texto: 'WhatsApp' },
	email: { icono: 'mail-outline', texto: 'Correo' },
	call: { icono: 'call-outline', texto: 'Llamada' },
	callback: { icono: 'call-outline', texto: 'Volver a llamar' },
	note: { icono: 'document-text-outline', texto: 'Nota' },
	task: { icono: 'checkbox-outline', texto: 'Tarea hecha' },
	task_created: { icono: 'checkbox-outline', texto: 'Tarea creada' },
	event: { icono: 'calendar-outline', texto: 'Cita hecha' },
	event_created: { icono: 'calendar-outline', texto: 'Cita creada' },
	created: { icono: 'person-add-outline', texto: 'Alta' },
	status: { icono: 'git-commit-outline', texto: 'Cambio de fase' },
}

export const tipoDeActividad = (
	tipo: string,
	legible: string | null,
): { icono: NombreIcono; texto: string | null } =>
	TIPOS_ACTIVIDAD[tipo] ?? { icono: 'ellipse-outline', texto: tipo === 'other' ? null : legible }
