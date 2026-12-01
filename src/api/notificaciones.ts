import { peticion } from '@/api/cliente'

import type { ListaNotificaciones, Notificacion, Paginacion } from '@/api/tipos'

// campos que el backend añade a cada aviso además de los del contrato
// (src/server/lib/movil/notificaciones.ts en backend-web)
export type NotificacionMovil = Notificacion & {
	// lead del cliente del aviso: si viene, al tocar se abre su ficha
	clienteId?: string | null
	tipo?: string
}

export type ListaNotificacionesMovil = Omit<ListaNotificaciones, 'items'> & {
	items: NotificacionMovil[]
}

export type PlataformaPush = 'android' | 'ios'

export const getNotificacionesMovil = (
	filtro: Paginacion = {},
): Promise<ListaNotificacionesMovil> => peticion('GET', '/api/movil/notificaciones', { query: filtro })

// token push del móvil (Expo «ExponentPushToken[…]» o, sin proyecto EAS, el nativo FCM/APNs)
export const registrarPushToken = (token: string, plataforma: PlataformaPush): Promise<unknown> =>
	peticion('POST', '/api/movil/push-token', { cuerpo: { token, plataforma } })
