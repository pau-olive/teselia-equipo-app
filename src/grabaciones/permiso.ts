import { PermissionsAndroid, Platform } from 'react-native'

import { TeseliaGrabaciones } from '../../modules/grabaciones'

import type { Permission } from 'react-native'

export type EstadoPermiso = 'concedido' | 'denegado' | 'bloqueado' | 'no_aplica'

// Android 13+ (API 33) reads audio with READ_MEDIA_AUDIO; Android 12 and older with READ_EXTERNAL_STORAGE
const permisoAudio = (): Permission =>
	typeof Platform.Version === 'number' && Platform.Version >= 33
		? PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO
		: PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE

// true only where the automatic upload can work: Android build of the app (not iPhone, not Expo Go)
export const grabacionesDisponibles = (): boolean => Platform.OS === 'android' && TeseliaGrabaciones !== null

export const tienePermiso = async (): Promise<boolean> => {
	if (Platform.OS !== 'android') return false
	return PermissionsAndroid.check(permisoAudio())
}

export const estadoPermiso = async (): Promise<EstadoPermiso> => {
	if (!grabacionesDisponibles()) return 'no_aplica'
	return (await tienePermiso()) ? 'concedido' : 'denegado'
}

export const pedirPermiso = async (): Promise<EstadoPermiso> => {
	if (!grabacionesDisponibles()) return 'no_aplica'
	const resultado = await PermissionsAndroid.request(permisoAudio(), {
		title: 'Subir grabaciones de llamadas',
		message:
			'Teselia Equipo necesita leer los audios del móvil para encontrar la grabación de cada llamada y subirla a la ficha del cliente.',
		buttonPositive: 'Permitir',
		buttonNegative: 'Ahora no',
	})
	if (resultado === PermissionsAndroid.RESULTS.GRANTED) return 'concedido'
	if (resultado === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'bloqueado'
	return 'denegado'
}
