import type { AudioMediaStore } from '../../modules/grabaciones'

// a recording "fits" a call when one of its timestamps is within ±2 min of the call
export const VENTANA_MS = 2 * 60 * 1000

/*
 * Samsung dialer (One UI 4 → 8) saves automatic call recordings in
 *   Recordings/Call/            (One UI 4+; older One UI: Call/ or Sounds/Call/)
 * with names like
 *   «Call recording Juan Pérez_241106_103512.m4a»   (prefix translated with the phone language,
 *   «Grabación de llamada 555010203_241106_103512.m4a»  name = contact or number, date = yyMMdd_HHmmss local)
 * and in very old versions «555010203_20241106103512.m4a». Other dialers (Google) use
 * «Recordings/Call recordings/». We never rely on one exact format: folder, name, number and dates are all scored.
 */
const CARPETA_LLAMADAS = /(^|\/)(recordings\/)?(sounds\/)?call( recordings?)?\//i
const NOMBRE_LLAMADAS = /(call recording|grabaci[oó]n de llamada|llamada|anruf|appel|chiamata|gravação)/i

const digitos = (texto: string): string => texto.replace(/\D+/g, '')

// last 9 digits: Spanish numbers without +34 / 0034
const cola9 = (telefono: string | null): string => {
	const d = digitos(telefono ?? '')
	return d.length >= 9 ? d.slice(-9) : d
}

const fechaLocal = (partes: number[], siglo: number): number | null => {
	const [a = 0, m = 1, d = 1, h = 0, mi = 0, s = 0] = partes
	if (m < 1 || m > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null
	return new Date(siglo + a, m - 1, d, h, mi, s).getTime()
}

// timestamp written in the file name (local time of the phone); no lookbehind (Hermes)
export const fechaDelNombre = (nombre: string): number | null => {
	const larga = /(^|\D)(20\d{2})(\d{2})(\d{2})[_-]?(\d{2})(\d{2})(\d{2})(\D|$)/.exec(nombre)
	if (larga !== null) return fechaLocal(larga.slice(2, 8).map(Number), 0)
	const corta = /(^|\D)(\d{2})(\d{2})(\d{2})[_-](\d{2})(\d{2})(\d{2})(\D|$)/.exec(nombre)
	if (corta !== null) return fechaLocal(corta.slice(2, 8).map(Number), 2000)
	return null
}

export type Encaje = { audio: AudioMediaStore; diferenciaMs: number; mismoNumero: boolean }

const pareceDeLlamada = (audio: AudioMediaStore): boolean =>
	CARPETA_LLAMADAS.test(`${audio.ruta.replace(/\\/g, '/')}${audio.ruta.endsWith('/') ? '' : '/'}`) ||
	NOMBRE_LLAMADAS.test(audio.nombre)

// picks the recording of this call among the audio files of MediaStore, or null
export const elegirGrabacion = (
	audios: AudioMediaStore[],
	telefono: string | null,
	inicioMs: number,
	finMs: number | null,
	yaUsadas: ReadonlySet<string>,
): Encaje | null => {
	const numero = cola9(telefono)
	const fin = finMs ?? inicioMs
	let mejor: Encaje | null = null

	for (const audio of audios) {
		if (yaUsadas.has(audio.uri) || audio.tamano <= 0) continue
		// drop the extension and the trailing date before looking for the phone number in the name
		const digitosNombre = digitos(
			audio.nombre.replace(/\.[^.]*$/, '').replace(/([_-]\d{6}[_-]\d{6}|[_-]?20\d{12})$/, ''),
		)
		const mismoNumero = numero.length >= 6 && digitosNombre.includes(numero)
		// a different long number in the name = recording of another call
		if (!mismoNumero && numero.length >= 6 && digitosNombre.length >= 9) continue
		if (!mismoNumero && !pareceDeLlamada(audio)) continue

		const diferencias: number[] = []
		const delNombre = fechaDelNombre(audio.nombre)
		if (delNombre !== null) diferencias.push(Math.abs(delNombre - inicioMs))
		diferencias.push(Math.abs(audio.modificadaMs - fin))
		if (audio.duracionMs > 0) diferencias.push(Math.abs(audio.modificadaMs - audio.duracionMs - inicioMs))
		diferencias.push(Math.abs(audio.anadidaMs - inicioMs))
		const diferenciaMs = Math.min(...diferencias)
		if (diferenciaMs > VENTANA_MS) continue

		const candidato: Encaje = { audio, diferenciaMs, mismoNumero }
		if (
			mejor === null ||
			(candidato.mismoNumero && !mejor.mismoNumero) ||
			(candidato.mismoNumero === mejor.mismoNumero && candidato.diferenciaMs < mejor.diferenciaMs)
		) {
			mejor = candidato
		}
	}
	return mejor
}

// content type for the upload (the dialer writes .m4a; some versions .amr / .3gp)
export const tipoDe = (audio: AudioMediaStore): string => {
	if (audio.mime !== '' && audio.mime.startsWith('audio/')) return audio.mime
	const ext = audio.nombre.split('.').pop()?.toLowerCase() ?? ''
	const porExtension: Record<string, string> = {
		m4a: 'audio/mp4',
		mp4: 'audio/mp4',
		aac: 'audio/aac',
		amr: 'audio/amr',
		'3gp': 'audio/3gpp',
		mp3: 'audio/mpeg',
		ogg: 'audio/ogg',
		wav: 'audio/wav',
	}
	return porExtension[ext] ?? 'audio/mp4'
}
