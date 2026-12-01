import { Alert, Linking, Platform } from 'react-native'

import { guardarLlamadaReciente } from '@/grabaciones-ios/almacen'

export const URL_NOTAS = 'mobilenotes://'

export const GUIA_DOS_PASOS =
	'1. En Notas, abre la nota de la llamada y toca ⋯ junto a la grabación → «Compartir audio».\n' +
	'2. En la lista, elige «Teselia». Se guarda sola en la ficha.'

export const abrirNotas = async (): Promise<void> => {
	try {
		await Linking.openURL(URL_NOTAS)
	} catch {
		Alert.alert('No se ha podido abrir Notas', 'Ábrela tú desde la pantalla de inicio.')
	}
}

export type DatosLlamadaIOS = {
	clienteId?: string | null
	// iso 8601; por defecto, ahora
	inicio?: string
	fin?: string | null
}

// iphone, al colgar: recuerda la llamada (App Group) y enseña la tarjeta para subir la grabación
// que iOS ha guardado en Notas. en android no hace nada (allí la grabación se sube sola).
export const avisarSubirGrabacionIOS = async (
	llamadaId: string,
	nombre: string,
	datos: DatosLlamadaIOS = {},
): Promise<void> => {
	if (Platform.OS !== 'ios') return
	const ahora = new Date().toISOString()
	try {
		await guardarLlamadaReciente({
			llamadaId,
			clienteId: datos.clienteId ?? null,
			cliente: nombre,
			inicio: datos.inicio ?? ahora,
			fin: datos.fin === undefined ? ahora : datos.fin,
			grabacionSubida: null,
		})
	} catch {
		// sin almacenamiento la grabación se puede asociar igual eligiendo la llamada a mano
	}
	Alert.alert(`Sube la grabación de la llamada con ${nombre}`, GUIA_DOS_PASOS, [
		{ text: 'Ahora no', style: 'cancel' },
		{ text: 'Abrir Notas', style: 'default', onPress: () => void abrirNotas() },
	])
}
