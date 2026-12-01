
import type { TextStyle, ViewStyle } from 'react-native'

// paleta de Teselia: un petróleo (#0E7490, blanco encima 5,4:1) como color de marca y de acción,
// su tono más oscuro para el pulsado, neutros gris azulado y un azul noche (#0B1220) para la
// cabecera oscura. Única fuente de colores de la app: nada de hex a pelo en las pantallas.
const CLARO = {
	// superficies
	fondo: '#F4F6FA',
	tarjeta: '#FFFFFF',
	superficieSuave: '#EEF1F6',
	// texto
	texto: '#141B2D',
	textoSuave: '#5A6478',
	// líneas
	borde: '#E3E8F0',
	bordeFuerte: '#CBD3DF',
	// marca / acción principal
	primario: '#0E7490',
	primarioPulsado: '#155E75',
	primarioSuave: '#E2F3F7',
	sobrePrimario: '#FFFFFF',
	// cabeceras (barra superior a sangre, como la web) y lo que va encima
	cabecera: '#0E7490',
	sobreCabecera: '#FFFFFF',
	sobreCabeceraSuave: 'rgba(255,255,255,0.74)',
	// estados (llevan información: no usarlos de adorno)
	peligro: '#C23B3B',
	peligroSuave: '#FCEDED',
	exito: '#00855A',
	exitoSuave: '#E3F6EE',
	aviso: '#A35F00',
	avisoSuave: '#FFF3DD',
	// el color del icono/splash (logo) y el de los botones destacados
	marca: '#0E7490',
	acento: '#0891B2',
	// color base de las sombras (se aplica con opacidad)
	sombra: '#0B1220',
} as const

const OSCURO: Record<keyof typeof CLARO, string> = {
	fondo: '#0B0F14',
	tarjeta: '#141A23',
	superficieSuave: '#1A212C',
	texto: '#F2F5FA',
	textoSuave: '#98A3B5',
	borde: '#232C3A',
	bordeFuerte: '#323D4F',
	primario: '#2DB3C9',
	primarioPulsado: '#22A0B5',
	primarioSuave: '#0F2A33',
	sobrePrimario: '#FFFFFF',
	cabecera: '#0B1220',
	sobreCabecera: '#FFFFFF',
	sobreCabeceraSuave: 'rgba(255,255,255,0.68)',
	peligro: '#F07A7A',
	peligroSuave: '#3A1C1F',
	exito: '#2BD99F',
	exitoSuave: '#0F2E24',
	aviso: '#F2B04A',
	avisoSuave: '#33270F',
	marca: '#0E7490',
	acento: '#2DB3C9',
	sombra: '#000000',
}

export type Colores = Record<keyof typeof CLARO, string>

// Inter, la misma letra que la web. En Android un fontWeight no
// elige el corte de una fuente propia: cada peso es su familia. <Texto> traduce fontWeight → familia
// solo; si pintas un <Text> o un TextInput a mano usa FUENTE.* o fuenteDe(peso).
export const FUENTE = {
	normal: 'Inter_400Regular',
	media: 'Inter_500Medium',
	semi: 'Inter_600SemiBold',
	negrita: 'Inter_700Bold',
} as const

// lo carga app/_layout.tsx con useFonts antes de quitar el splash
export const FICHEROS_FUENTE = {
	[FUENTE.normal]: require('../../assets/fonts/Inter_400Regular.ttf'),
	[FUENTE.media]: require('../../assets/fonts/Inter_500Medium.ttf'),
	[FUENTE.semi]: require('../../assets/fonts/Inter_600SemiBold.ttf'),
	[FUENTE.negrita]: require('../../assets/fonts/Inter_700Bold.ttf'),
}

export const fuenteDe = (peso: TextStyle['fontWeight']): string => {
	const n = peso === 'bold' ? 700 : peso === 'normal' || peso === undefined ? 400 : Number(peso)
	if (n >= 700) return FUENTE.negrita
	if (n >= 600) return FUENTE.semi
	if (n >= 500) return FUENTE.media
	return FUENTE.normal
}

// «super fácil»: letra grande para todo el equipo (comerciales en la calle, con prisa)
export const TAMANO = {
	pequeno: 15,
	normal: 18,
	grande: 20,
	titulo: 26,
	tituloGrande: 32,
} as const

export const ESPACIO = {
	xs: 4,
	s: 8,
	m: 16,
	l: 24,
	xl: 32,
	xxl: 48,
} as const

// borde casi recto en botones y campos (firma de la marca: la web usa 2-4 px), tarjetas de 12,
// hojas y burbujas de 20; `total` para píldoras y círculos
export const RADIO = { s: 6, m: 12, l: 20, total: 999 } as const

// mínimo alto de cualquier cosa que se toque
export const ALTO_TOQUE = 56

// sombras suaves (claro). En oscuro no se ven: allí separan los bordes.
export const SOMBRA: Record<'suave' | 'media' | 'alta', ViewStyle> = {
	suave: { boxShadow: '0 1px 2px rgba(11,18,32,0.05), 0 2px 8px rgba(11,18,32,0.04)' },
	media: { boxShadow: '0 2px 4px rgba(11,18,32,0.06), 0 8px 24px rgba(11,18,32,0.08)' },
	alta: { boxShadow: '0 8px 16px rgba(11,18,32,0.10), 0 24px 48px rgba(11,18,32,0.14)' },
}

// decisión de diseño: la app siempre en claro (blanca), aunque el móvil esté en modo oscuro
export const useColores = (): Colores => CLARO

export const useEsOscuro = (): boolean => false

// la sombra solo en claro; en oscuro devuelve un estilo vacío
export const useSombra = (nivel: keyof typeof SOMBRA = 'suave'): ViewStyle => {
	const oscuro = useEsOscuro()
	return oscuro ? {} : SOMBRA[nivel]
}
