import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useNoLeidas } from '@/hooks/use-no-leidas'
import { FUENTE, RADIO, useColores, useEsOscuro } from '@/ui'

import type { ComponentProps } from 'react'

type NombreIcono = ComponentProps<typeof Ionicons>['name']

// pestañas de abajo: una carpeta por apartado, cada una con su pila (las fichas van dentro).
// La activa lleva el icono relleno sobre una píldora azul suave (se ve de un vistazo dónde estás).
export default function PestanasLayout() {
	const colores = useColores()
	const oscuro = useEsOscuro()
	const { noLeidas } = useNoLeidas()
	const huecos = useSafeAreaInsets()

	const icono =
		(lleno: NombreIcono, vacio: NombreIcono) =>
		({ focused }: { focused: boolean }) => (
			<View
				style={[
					estilos.pildora,
					focused && { backgroundColor: colores.primarioSuave },
				]}
			>
				<Ionicons
					name={focused ? lleno : vacio}
					size={24}
					color={focused ? colores.primario : colores.textoSuave}
				/>
			</View>
		)

	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarActiveTintColor: colores.primario,
				tabBarInactiveTintColor: colores.textoSuave,
				tabBarStyle: {
					backgroundColor: colores.tarjeta,
					borderTopColor: colores.borde,
					borderTopWidth: StyleSheet.hairlineWidth,
					// alto propio: cabe la píldora del icono + la etiqueta con aire
					height: 68 + huecos.bottom,
					paddingTop: 8,
					paddingBottom: huecos.bottom + 8,
					...(oscuro ? {} : { boxShadow: '0 -4px 16px rgba(11,21,51,0.05)' }),
				},
				tabBarItemStyle: estilos.item,
				tabBarLabelStyle: estilos.etiqueta,
				tabBarAllowFontScaling: false,
			}}
		>
			<Tabs.Screen
				name="clientes"
				options={{ title: 'Clientes', tabBarIcon: icono('people', 'people-outline') }}
			/>
			<Tabs.Screen
				name="activos"
				options={{ title: 'Activos', tabBarIcon: icono('business', 'business-outline') }}
			/>
			<Tabs.Screen
				name="calendario"
				options={{ title: 'Calendario', tabBarIcon: icono('calendar', 'calendar-outline') }}
			/>
			<Tabs.Screen
				name="tareas"
				options={{ title: 'Tareas', tabBarIcon: icono('checkbox', 'checkbox-outline') }}
			/>
			<Tabs.Screen
				name="mas"
				options={{
					title: 'Más',
					tabBarIcon: icono('grid', 'grid-outline'),
					tabBarBadge: noLeidas > 0 ? (noLeidas > 99 ? '99+' : noLeidas) : undefined,
					tabBarBadgeStyle: {
						backgroundColor: colores.peligro,
						color: colores.sobrePrimario,
						fontFamily: FUENTE.semi,
						fontSize: 12,
					},
				}}
			/>
		</Tabs>
	)
}

const estilos = StyleSheet.create({
	item: { gap: 2 },
	pildora: {
		width: 56,
		height: 32,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	etiqueta: { fontSize: 13, lineHeight: 16, fontFamily: FUENTE.semi },
})
