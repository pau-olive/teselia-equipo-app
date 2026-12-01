import { File, UploadType } from 'expo-file-system'

import { ApiError } from '@/api/cliente'
import { confirmarFoto, pedirSubidaFoto } from '@/api/investigacion'

import type { FotoInvestigacion } from '@/api/investigacion'

export type FotoElegida = {
	uri: string
	mimeType: string | null
	fileSize: number | null
	fileName: string | null
}

const MIME_POR_EXTENSION: Record<string, string> = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	heic: 'image/heic',
	heif: 'image/heif',
	webp: 'image/webp',
}

const mimeDe = (foto: FotoElegida): string => {
	if (foto.mimeType?.startsWith('image/') === true) return foto.mimeType
	const nombre = (foto.fileName ?? foto.uri).toLowerCase().split('?')[0] ?? ''
	const ext = nombre.split('.').at(-1) ?? ''
	return MIME_POR_EXTENSION[ext] ?? 'image/jpeg'
}

// sube una foto a la investigación: pide la URL firmada, PUT con progreso (0..1) y confirma.
// Devuelve la foto creada si el servidor la manda (si no, null y la pantalla recarga la lista).
export const subirFotoInvestigacion = async (
	activoId: string,
	foto: FotoElegida,
	onProgreso: (fraccion: number) => void,
): Promise<FotoInvestigacion | null> => {
	const contentType = mimeDe(foto)
	const fichero = new File(foto.uri)
	if (!fichero.exists) throw new ApiError(400, 'No se encuentra la foto. Vuelve a hacerla.')
	const tamano = fichero.size ?? foto.fileSize ?? 0

	const nombre = (foto.fileName ?? foto.uri.split('/').at(-1) ?? 'foto.jpg').split('?')[0] ?? 'foto.jpg'
	const { uploadUrl, path } = await pedirSubidaFoto(activoId, { nombre, contentType, tamano })

	let estado: number
	try {
		const tarea = fichero.createUploadTask(uploadUrl, {
			httpMethod: 'PUT',
			uploadType: UploadType.BINARY_CONTENT,
			headers: { 'Content-Type': contentType, 'x-upsert': 'true' },
			mimeType: contentType,
			// la app está delante mientras sube: así la promesa y el progreso no se pierden
			sessionType: 'foreground',
			onProgress: ({ bytesSent, totalBytes }) => {
				if (totalBytes > 0) onProgreso(Math.min(1, bytesSent / totalBytes))
			},
		})
		const resultado = await tarea.uploadAsync()
		estado = resultado.status
	} catch {
		throw new ApiError(0, 'No se ha podido subir la foto. Revisa internet e inténtalo de nuevo.')
	}
	if (estado < 200 || estado >= 300) {
		throw new ApiError(estado, 'No se ha podido subir la foto. Inténtalo de nuevo.')
	}
	onProgreso(1)

	const res = await confirmarFoto(activoId, { path, nombre, contentType, tamano })
	if (res.foto !== undefined) return res.foto
	if (typeof res.id === 'string' && typeof res.url === 'string') {
		return { id: res.id, url: res.url, nota: res.nota ?? null }
	}
	return null
}
