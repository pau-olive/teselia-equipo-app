import { useFonts } from 'expo-font'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Platform, StyleSheet, View } from 'react-native'

import { ProveedorSesion, useSesion } from '@/auth/sesion'
import { ProveedorNoLeidas } from '@/hooks/use-no-leidas'
import { GestorPush } from '@/push/gestor-push'
import { ConsentimientoControl } from '@/grabaciones/consentimiento-control'
import { Actualizaciones } from '@/actualizacion/actualizacion'
import { PreguntarNombreDispositivo } from '@/dispositivo/nombre-modal'
import { EntrantesIos } from '@/llamadas/entrantes-ios'
import { EscuchaPortatil } from '@/llamadas/EscuchaPortatil'
import { conectarGrabaciones } from '@/llamadas/conectar-grabaciones'
import { Boton, EstadoError, ESPACIO, FICHEROS_FUENTE, FUENTE, useColores, useEsOscuro } from '@/ui'

import type { Theme } from 'expo-router'

void SplashScreen.preventAutoHideAsync()

const Navegacion = () => {
	const { estado, errorYo, reintentar, salir } = useSesion()
	const colores = useColores()
	const oscuro = useEsOscuro()

	useEffect(() => {
		if (estado !== 'cargando') void SplashScreen.hideAsync()
	}, [estado])

	if (estado === 'cargando') return null

	if (estado === 'error') {
		return (
			<View style={[estilos.error, { backgroundColor: colores.fondo }]}>
				<StatusBar style={oscuro ? 'light' : 'dark'} />
				<EstadoError mensaje={errorYo ?? undefined} onReintentar={reintentar} />
				<Boton texto="Cerrar sesión" variante="secundario" onPress={() => void salir()} />
			</View>
		)
	}

	const dentro = estado === 'dentro'
	return (
		<Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.fondo } }}>
			<Stack.Protected guard={dentro}>
				<Stack.Screen name="(tabs)" />
			</Stack.Protected>
			<Stack.Protected guard={!dentro}>
				<Stack.Screen name="entrar" />
			</Stack.Protected>
		</Stack>
	)
}

// subir/avisar grabaciones al registrar cada llamada (una sola vez, al cargar la app)
conectarGrabaciones()

export default function RootLayout() {
	const oscuro = useEsOscuro()
	const colores = useColores()
	// Inter (la letra de la web). Si no carga, se sigue con la del sistema: nunca bloquea la app
	const [fuentesListas, errorFuentes] = useFonts(FICHEROS_FUENTE)
	const base = oscuro ? DarkTheme : DefaultTheme
	const tema: Theme = {
		...base,
		colors: {
			...base.colors,
			primary: colores.primario,
			background: colores.fondo,
			card: colores.tarjeta,
			text: colores.texto,
			border: colores.borde,
			notification: colores.peligro,
		},
		fonts: {
			regular: { fontFamily: FUENTE.normal, fontWeight: '400' },
			medium: { fontFamily: FUENTE.media, fontWeight: '500' },
			bold: { fontFamily: FUENTE.semi, fontWeight: '600' },
			heavy: { fontFamily: FUENTE.negrita, fontWeight: '700' },
		},
	}

	// el splash sigue puesto (preventAutoHideAsync) hasta tener la letra
	if (!fuentesListas && errorFuentes === null) return null

	return (
		<ThemeProvider value={tema}>
			{/* cabeceras de color de marca (claro) y azul noche (oscuro): la barra de estado siempre en blanco */}
			<StatusBar style="light" />
			<ProveedorSesion>
				<ProveedorNoLeidas>
					<Navegacion />
					{/* push only exists on android/ios (expo-notifications has no web support for it) */}
					{Platform.OS === 'web' ? null : <GestorPush />}
					<EscuchaPortatil />
					<ConsentimientoControl />
					<PreguntarNombreDispositivo />
					<Actualizaciones />
					<EntrantesIos />
				</ProveedorNoLeidas>
			</ProveedorSesion>
		</ThemeProvider>
	)
}

const estilos = StyleSheet.create({
	error: { flex: 1, padding: ESPACIO.l, paddingBottom: ESPACIO.xl },
})
