import { File, UploadType } from 'expo-file-system'

import { ApiError } from '@/api/cliente'
import { confirmarGrabacion, pedirSubidaGrabacion } from '@/api/grabaciones'
import { marcarGrabacionSubida } from '@/grabaciones-ios/almacen'

// extensiones de audio que acepta la extensión «Teselia» (Notas exporta .m4a)
const MIME_POR_EXTENSION: Record<string, string> = {
	m4a: 'audio/mp4',
	mp4: 'audio/mp4',
	aac: 'audio/aac',
	caf: 'audio/x-caf',
	wav: 'audio/wav',
	mp3: 'audio/mpeg',
}

const extension = (nombre: string): string => {
	const partes = nombre.toLowerCase().split('?')[0]?.split('.') ?? []
	return partes.length > 1 ? (partes.at(-1) ?? '') : ''
}

export type AudioCompartido = {
	path: string
	fileName: string | null
	mimeType: string | null
	size: number | null
}

// el mime que se manda al backend: el de la extensión manda (ios da «audio/x-m4a», poco estándar)
export const mimeDeAudio = (audio: AudioCompartido): string | null => {
	const porExtension = MIME_POR_EXTENSION[extension(audio.fileName ?? audio.path)]
	if (porExtension !== undefined) return porExtension
	if (audio.mimeType?.startsWith('audio/') === true) return audio.mimeType
	return null
}

export const esAudio = (audio: AudioCompartido): boolean => mimeDeAudio(audio) !== null

// sube el audio compartido a la ficha de la llamada y borra la copia local del App Group
export const subirGrabacionIOS = async (llamadaId: string, audio: AudioCompartido): Promise<void> => {
	const contentType = mimeDeAudio(audio)
	if (contentType === null) throw new ApiError(400, 'Eso no es un audio. Comparte la grabación desde Notas.')

	const fichero = new File(audio.path)
	if (!fichero.exists) throw new ApiError(400, 'No se encuentra el audio. Vuelve a compartirlo desde Notas.')
	const tamano = fichero.size ?? audio.size ?? 0

	const { uploadUrl, path } = await pedirSubidaGrabacion(llamadaId, { contentType, tamano })

	let estado: number
	try {
		const resultado = await fichero.upload(uploadUrl, {
			httpMethod: 'PUT',
			uploadType: UploadType.BINARY_CONTENT,
			headers: { 'Content-Type': contentType, 'x-upsert': 'true' },
			mimeType: contentType,
			// la app está delante mientras sube: así la promesa no se pierde
			sessionType: 'foreground',
		})
		estado = resultado.status
	} catch {
		throw new ApiError(0, 'No se ha podido subir el audio. Revisa internet e inténtalo de nuevo.')
	}
	if (estado < 200 || estado >= 300) {
		throw new ApiError(estado, 'No se ha podido subir el audio. Inténtalo de nuevo.')
	}

	await confirmarGrabacion(llamadaId, { path })
	await marcarGrabacionSubida(llamadaId).catch(() => undefined)
	try {
		fichero.delete()
	} catch {
		// la copia en el App Group se limpia sola en la siguiente vez; no es un error para el usuario
	}
}
