// últimas llamadas hechas desde la app, guardadas en el App Group de iOS
// (group.dev.pauolive.teselia.equipo) para que la grabación compartida desde Notas se asocie sola.
// es un json pequeño: lo puede leer también la Share Extension si algún día hace la subida ella misma.
import { Directory, File, Paths } from 'expo-file-system'

export const APP_GROUP = 'group.dev.pauolive.teselia.equipo'

// una grabación compartida se asocia sola a la última llamada si terminó hace menos de esto
export const VENTANA_AUTOMATICA_MS = 2 * 60 * 60 * 1000
// cuántas llamadas se ofrecen para elegir a mano
export const LLAMADAS_A_ELEGIR = 5
const MAXIMO_GUARDADAS = 20

export type LlamadaReciente = {
	llamadaId: string
	clienteId: string | null
	cliente: string
	// iso 8601
	inicio: string
	fin: string | null
	// iso 8601 de cuando se subió la grabación (null = aún sin grabación)
	grabacionSubida: string | null
}

const NOMBRE_FICHERO = 'teselia-llamadas-recientes.json'

// carpeta compartida del App Group; si la app no tiene el entitlement (expo go, simulador sin
// firmar) se usa la carpeta de documentos para que el resto del flujo siga funcionando
const carpeta = (): Directory => {
	try {
		const compartida = Paths.appleSharedContainers[APP_GROUP]
		if (compartida !== undefined) return compartida
	} catch {
		// android / web: no hay contenedores compartidos
	}
	return Paths.document
}

const fichero = (): File => new File(carpeta(), NOMBRE_FICHERO)

const esLlamada = (valor: unknown): valor is LlamadaReciente => {
	if (typeof valor !== 'object' || valor === null) return false
	const v = valor as Record<string, unknown>
	return typeof v.llamadaId === 'string' && typeof v.cliente === 'string' && typeof v.inicio === 'string'
}

export const leerLlamadasRecientes = async (): Promise<LlamadaReciente[]> => {
	try {
		const f = fichero()
		if (!f.exists) return []
		const datos: unknown = JSON.parse(await f.text())
		if (!Array.isArray(datos)) return []
		return datos
			.filter(esLlamada)
			.map(l => ({ ...l, clienteId: l.clienteId ?? null, fin: l.fin ?? null, grabacionSubida: l.grabacionSubida ?? null }))
			.sort((a, b) => momento(b) - momento(a))
	} catch {
		return []
	}
}

const escribir = async (llamadas: LlamadaReciente[]): Promise<void> => {
	const f = fichero()
	if (!f.exists) f.create({ intermediates: true })
	await f.write(JSON.stringify(llamadas.slice(0, MAXIMO_GUARDADAS)))
}

// guarda (o actualiza) una llamada; la más reciente queda la primera
export const guardarLlamadaReciente = async (llamada: LlamadaReciente): Promise<void> => {
	const resto = (await leerLlamadasRecientes()).filter(l => l.llamadaId !== llamada.llamadaId)
	await escribir([llamada, ...resto].sort((a, b) => momento(b) - momento(a)))
}

export const marcarGrabacionSubida = async (llamadaId: string): Promise<void> => {
	const llamadas = await leerLlamadasRecientes()
	await escribir(
		llamadas.map(l =>
			l.llamadaId === llamadaId ? { ...l, grabacionSubida: new Date().toISOString() } : l,
		),
	)
}

// fin de la llamada (o su inicio si no se sabe cuándo colgó)
const momento = (l: LlamadaReciente): number => {
	const t = Date.parse(l.fin ?? l.inicio)
	return Number.isNaN(t) ? 0 : t
}

// la última llamada, si es de las últimas 2 horas → la grabación se asocia sin preguntar
export const llamadaAutomatica = (
	llamadas: LlamadaReciente[],
	ahora: number = Date.now(),
): LlamadaReciente | null => {
	const ultima = llamadas[0]
	if (ultima === undefined) return null
	const hace = ahora - momento(ultima)
	return hace >= -5 * 60 * 1000 && hace <= VENTANA_AUTOMATICA_MS ? ultima : null
}
