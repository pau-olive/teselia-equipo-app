import { requireOptionalNativeModule } from 'expo'

// one audio file of MediaStore (Android), as returned by the native module
export type AudioMediaStore = {
	uri: string
	nombre: string
	// RELATIVE_PATH (Android 10+, e.g. "Recordings/Call/") or absolute DATA path (Android 9 and older)
	ruta: string
	tamano: number
	mime: string
	anadidaMs: number
	modificadaMs: number
	duracionMs: number
}

type ModuloNativo = {
	fabricante: string
	sdk: number
	buscarAudios(desdeMs: number, hastaMs: number): Promise<AudioMediaStore[]>
	subirAudio(uri: string, url: string, contentType: string): Promise<number>
	// grabación automática propia (servicio de accesibilidad; Xiaomi, Pixel… sin grabador del marcador)
	grabacionAutomaticaActiva(): boolean
	fuenteGrabacion(): number
	abrirAjustesAccesibilidad(): void
	servicioGrabacionVivo?(): boolean
	registraTodas?(): boolean
	fijarRegistraTodas?(si: boolean): void
	abrirInicioAutomatico?(): boolean
	// soporte remoto de Teselia (el servidor ve y controla el móvil)
	controlAceptado?(): boolean
	fijarControlAceptado?(si: boolean): void
	capacidadesControl?(): { vivo: boolean; ventana: boolean; gestos: boolean; captura: boolean }
	// actualizaciones del APK sin Play
	versionCodeNativo?(): number
	descargarActualizacion?(url: string, versionCode: number): boolean
	estadoActualizacion?(): string
	instalarActualizacion?(): boolean
	armarGrabacion(): void
	desarmarGrabacion(): void
	configurarDispositivo(
		apiUrl: string,
		supabaseUrl: string,
		anonKey: string,
		uid: string,
		llave: string,
		dispositivoId?: string | null,
	): void
	olvidarDispositivo(): void
	escuchaNativaActiva(): boolean
	leerLlamadaNativa(): string | null
	borrarLlamadaNativa(): void
	addListener(evento: 'onLlamadaNativa', oyente: (e: { json: string }) => void): { remove: () => void }
}

// null on iPhone, web and Expo Go (the module only exists in the Android build of the app)
export const TeseliaGrabaciones = requireOptionalNativeModule<ModuloNativo>('TeseliaGrabaciones')
