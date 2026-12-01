import Constants from 'expo-constants'
import { Alert, Image, StyleSheet, View } from 'react-native'

import { useSesion } from '@/auth/sesion'
import { Boton, ESPACIO, Etiqueta, Fila, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'

// nombres legibles de los roles conocidos; el resto se muestra tal cual, sin guiones bajos
const NOMBRE_ROL: Record<string, string> = {
	admin: 'Administración',
	super_admin: 'Administración',
	superadmin: 'Administración',
	gestor: 'Gestor',
	gestor_comercial: 'Gestor comercial',
	comercial: 'Comercial',
	practicas: 'Prácticas',
	becario: 'Prácticas',
}

const textoRol = (rol: string): string => {
	const limpio = rol.trim()
	if (limpio === '') return ''
	const conocido = NOMBRE_ROL[limpio.toLowerCase()]
	if (conocido !== undefined) return conocido
	const legible = limpio.replace(/[_-]+/g, ' ')
	return legible.charAt(0).toUpperCase() + legible.slice(1)
}

// iniciales de nombre y primer apellido («Pau Olivé» → «PO»); sin nombre, la del correo
const iniciales = (nombre: string | undefined, email: string | undefined): string => {
	const partes = (nombre ?? '').trim().split(/\s+/).filter(p => p !== '')
	if (partes.length >= 2) return `${partes[0].charAt(0)}${partes[1].charAt(0)}`.toUpperCase()
	if (partes.length === 1) return partes[0].charAt(0).toUpperCase()
	return (email ?? '?').trim().charAt(0).toUpperCase() || '?'
}

export default function Perfil() {
	const { yo, salir } = useSesion()
	const colores = useColores()
	const rol = textoRol(yo?.rol ?? '')
	const version = Constants.expoConfig?.version ?? ''

	const confirmarSalida = () => {
		Alert.alert('¿Cerrar sesión?', 'Tendrás que volver a entrar con tu correo y contraseña.', [
			{ text: 'Volver', style: 'cancel' },
			{ text: 'Cerrar sesión', style: 'destructive', onPress: () => void salir() },
		])
	}

	return (
		<Pantalla titulo="Perfil">
			<Tarjeta relleno="amplio" style={estilos.cabecera}>
				{yo?.avatarUrl ? (
					<Image
						source={{ uri: yo.avatarUrl }}
						style={[estilos.avatar, { borderColor: colores.primarioSuave }]}
						accessibilityIgnoresInvertColors
					/>
				) : (
					<View
						style={[estilos.avatar, { backgroundColor: colores.primario, borderColor: colores.primarioSuave }]}
						accessibilityElementsHidden
						importantForAccessibility="no-hide-descendants"
					>
						<Texto variante="titulo" style={[estilos.iniciales, { color: colores.sobrePrimario }]}>
							{iniciales(yo?.nombre, yo?.email)}
						</Texto>
					</View>
				)}
				<View style={estilos.textos}>
					<Texto variante="titulo" style={estilos.centrado} numberOfLines={2}>
						{yo?.nombre || 'Sin nombre'}
					</Texto>
					{rol === '' ? null : (
						<View style={estilos.etiqueta}>
							<Etiqueta texto={rol} tono="marca" />
						</View>
					)}
				</View>
			</Tarjeta>

			<Tarjeta style={estilos.grupo}>
				<Fila icono="mail-outline" titulo="Correo" subtitulo={yo?.email || '—'} />
				<Fila icono="shield-checkmark-outline" titulo="Rol" subtitulo={rol || '—'} />
				<Fila
					icono="phone-portrait-outline"
					titulo="Versión de la app"
					subtitulo={version === '' ? 'Teselia Equipo' : `Teselia Equipo ${version}`}
					ultima
				/>
			</Tarjeta>

			<View style={estilos.salida}>
				<Boton texto="Cerrar sesión" variante="peligro" icono="log-out-outline" onPress={confirmarSalida} />
				<Texto variante="pequeno" style={estilos.centrado}>
					Saldrás de la app en este móvil. Tus clientes y llamadas siguen guardados.
				</Texto>
			</View>
		</Pantalla>
	)
}

const TAM_AVATAR = 96

const estilos = StyleSheet.create({
	cabecera: { alignItems: 'center' },
	avatar: {
		width: TAM_AVATAR,
		height: TAM_AVATAR,
		borderRadius: RADIO.total,
		borderWidth: 4,
		alignItems: 'center',
		justifyContent: 'center',
	},
	iniciales: { fontSize: 34, lineHeight: 40 },
	textos: { alignItems: 'center', gap: ESPACIO.s, alignSelf: 'stretch' },
	etiqueta: { alignItems: 'center' },
	centrado: { textAlign: 'center' },
	grupo: { padding: 0, gap: 0, overflow: 'hidden' },
	salida: { gap: ESPACIO.s, marginTop: ESPACIO.s },
})
