import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { Platform, StyleSheet, View } from 'react-native'

import { useNoLeidas } from '@/hooks/use-no-leidas'
import { ESPACIO, Pantalla, Tarjeta, Texto, useColores } from '@/ui'

import type { Href } from 'expo-router'
import type { ComponentProps } from 'react'

type Opcion = {
	titulo: string
	texto: string
	icono: ComponentProps<typeof Ionicons>['name']
	ruta: Href
}

const OPCIONES: Opcion[] = [
	{
		titulo: 'Revisar llamadas',
		texto: 'Resumen y tareas que saca la IA de tus llamadas grabadas',
		icono: 'sparkles-outline',
		ruta: '/mas/revisiones' as Href,
	},
	{
		titulo: 'Notificaciones',
		texto: 'Tus avisos',
		icono: 'notifications-outline',
		ruta: '/mas/notificaciones',
	},
	{
		titulo: 'Investigación',
		texto: 'Visitas a activos: estado, ocupación y fotos',
		icono: 'search-outline',
		ruta: '/mas/investigacion',
	},
	{
		titulo: 'Ocupas',
		texto: 'Gestión de ocupas por fases y ruta de visitas',
		icono: 'key-outline',
		ruta: '/mas/ocupas' as Href,
	},
	{ titulo: 'Soporte', texto: 'Pide ayuda', icono: 'help-buoy-outline', ruta: '/mas/soporte' },
	{
		titulo: 'Prácticas',
		texto: 'Tu horario, tus horas y tu progreso',
		icono: 'school-outline',
		ruta: '/mas/practicas',
	},
	{
		titulo: 'Grabaciones',
		texto: 'Subida de las llamadas grabadas',
		icono: 'mic-outline',
		ruta: '/mas/grabaciones',
	},
	{
		titulo: 'Perfil',
		texto: 'Tu cuenta y cerrar sesión',
		icono: 'person-circle-outline',
		ruta: '/mas/perfil',
	},
]

// iPhone: apuntar una llamada que te han hecho (iOS no deja grabarla ni saber el número solo)
if (Platform.OS === 'ios')
	OPCIONES.splice(1, 0, {
		titulo: 'Apuntar llamada entrante',
		texto: 'Te ha llamado un cliente: apúntala y sube la grabación',
		icono: 'call-outline',
		ruta: '/mas/entrante' as Href,
	})

export default function Mas() {
	const router = useRouter()
	const colores = useColores()
	const { noLeidas } = useNoLeidas()

	return (
		<Pantalla titulo="Más">
			{OPCIONES.map(opcion => {
				const globo = opcion.ruta === '/mas/notificaciones' && noLeidas > 0
				return (
					<Tarjeta
						key={opcion.titulo}
						onPress={() => router.push(opcion.ruta)}
						accessibilityLabel={globo ? `${opcion.titulo}, ${noLeidas} sin leer` : opcion.titulo}
					>
						<View style={estilos.fila}>
							<Ionicons name={opcion.icono} size={30} color={colores.primario} />
							<View style={estilos.textos}>
								<Texto variante="subtitulo">{opcion.titulo}</Texto>
								<Texto variante="suave">{opcion.texto}</Texto>
							</View>
							{globo ? (
								<View style={[estilos.globo, { backgroundColor: colores.peligro }]}>
									<Texto variante="pequeno" style={[estilos.numero, { color: colores.sobrePrimario }]}>
										{noLeidas > 99 ? '99+' : noLeidas}
									</Texto>
								</View>
							) : null}
							<Ionicons name="chevron-forward" size={24} color={colores.textoSuave} />
						</View>
					</Tarjeta>
				)
			})}
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	textos: { flex: 1 },
	globo: {
		minWidth: 28,
		height: 28,
		borderRadius: 14,
		paddingHorizontal: ESPACIO.s,
		alignItems: 'center',
		justifyContent: 'center',
	},
	numero: { fontWeight: '700' },
})
