import { Stack } from 'expo-router'

import { PantallaGrabacionCompartida } from '@/grabaciones-ios/pantalla-compartir'
import { FUENTE, useColores } from '@/ui'

// destino del deep link de la extensión «Teselia» (iPhone): audio compartido desde Notas.
// Está fuera de las pestañas (la pila raíz va sin cabecera): aquí se le da la misma franja azul
// (navy en oscuro) que al resto, para que la barra de estado en blanco se lea encima.
export default function GrabacionIOS() {
	const colores = useColores()
	return (
		<>
			<Stack.Screen
				options={{
					headerShown: true,
					title: 'Grabación',
					headerStyle: { backgroundColor: colores.cabecera },
					headerTintColor: colores.sobreCabecera,
					headerTitleStyle: { color: colores.sobreCabecera, fontSize: 20, fontFamily: FUENTE.semi },
					headerTitleAlign: 'left',
					headerShadowVisible: false,
					headerBackButtonDisplayMode: 'minimal',
					contentStyle: { backgroundColor: colores.fondo },
				}}
			/>
			<PantallaGrabacionCompartida />
		</>
	)
}
