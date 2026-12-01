import { Stack } from 'expo-router'

import { FUENTE, useColores } from '@/ui/tema'

// pila de una pestaña: la misma cabecera en todas partes (franja color de marca a sangre, como la barra
// de la web; navy en oscuro). Cada pantalla pone su título con <Pantalla titulo>.
export const PilaDeApartado = () => {
	const colores = useColores()
	return (
		<Stack
			screenOptions={{
				headerStyle: { backgroundColor: colores.cabecera },
				headerTintColor: colores.sobreCabecera,
				headerTitleStyle: {
					color: colores.sobreCabecera,
					fontSize: 20,
					fontFamily: FUENTE.semi,
				},
				headerTitleAlign: 'left',
				headerShadowVisible: false,
				headerBackButtonDisplayMode: 'minimal',
				contentStyle: { backgroundColor: colores.fondo },
			}}
		/>
	)
}
