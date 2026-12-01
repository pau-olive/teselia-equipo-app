import { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useSesion } from '@/auth/sesion'
import { ENTORNO } from '@/config/entorno'
import { Aviso, Boton, Campo, ESPACIO, Marca, RADIO, Texto, useColores, useSombra } from '@/ui'

export default function Entrar() {
	const { entrar, aviso } = useSesion()
	const colores = useColores()
	const sombra = useSombra('alta')
	const huecos = useSafeAreaInsets()
	const [email, setEmail] = useState(ENTORNO.DEMO ? 'demo@example.com' : '')
	const [contrasena, setContrasena] = useState(ENTORNO.DEMO ? 'demo' : '')
	const [error, setError] = useState<string | null>(null)
	const [enviando, setEnviando] = useState(false)

	const enviar = async () => {
		if (email.trim() === '' || contrasena === '') {
			setError('Escribe tu email y tu contraseña.')
			return
		}
		setError(null)
		setEnviando(true)
		const fallo = await entrar(email, contrasena)
		setEnviando(false)
		if (fallo !== null) setError(fallo)
	}

	const mensaje = error ?? aviso

	return (
		<View style={[estilos.base, { backgroundColor: colores.fondo }]}>
			<KeyboardAvoidingView
				style={estilos.base}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			>
				<ScrollView
					style={estilos.base}
					contentContainerStyle={estilos.contenido}
					keyboardShouldPersistTaps="handled"
					bounces={false}
					overScrollMode="never"
				>
					{/* franja de color de marca, como la barra de la web */}
					<View
						style={[
							estilos.franja,
							{ backgroundColor: colores.cabecera, paddingTop: huecos.top + ESPACIO.l },
						]}
					>
						{/* el cubo enorme y casi transparente: textura de marca, no información */}
						<Image
							source={require('../assets/images/splash-icon.png')}
							style={estilos.filigrana}
							resizeMode="contain"
							accessibilityElementsHidden
							importantForAccessibility="no-hide-descendants"
						/>
						<Marca fondo="sobreAzul" tamano={44} />
						<View style={estilos.saludo}>
							<Texto
								variante="tituloGrande"
								style={{ color: colores.sobreCabecera }}
								accessibilityRole="header"
							>
								Hola de nuevo
							</Texto>
							<Texto style={{ color: colores.sobreCabeceraSuave }}>
								Tus clientes, activos y tareas, en el bolsillo.
							</Texto>
						</View>
					</View>

					{/* hoja blanca con el formulario, montada sobre la franja */}
					<View style={[estilos.hojaFondo, { backgroundColor: colores.fondo }]}>
						<View
							style={[
								estilos.hoja,
								sombra,
								{ backgroundColor: colores.tarjeta, borderColor: colores.borde },
							]}
						>
							<View style={estilos.encabezado}>
								<Texto variante="titulo">Entrar</Texto>
								<Texto variante="suave">Con tu email y contraseña de Teselia.</Texto>
							</View>

							<Campo
								etiqueta="Email"
								icono="mail-outline"
								value={email}
								onChangeText={setEmail}
								placeholder="tu@email.com"
								autoCapitalize="none"
								autoCorrect={false}
								keyboardType="email-address"
								autoComplete="email"
								textContentType="username"
								returnKeyType="next"
							/>
							<Campo
								etiqueta="Contraseña"
								icono="lock-closed-outline"
								value={contrasena}
								onChangeText={setContrasena}
								placeholder="Tu contraseña"
								secureTextEntry
								autoComplete="password"
								textContentType="password"
								returnKeyType="go"
								onSubmitEditing={() => void enviar()}
							/>

							{ENTORNO.DEMO ? (
								<Aviso tono="info">
									Modo demo: sin servidor, con datos inventados. Entra con cualquier email y contraseña.
								</Aviso>
							) : null}

							{mensaje === null ? null : <Aviso tono="error">{mensaje}</Aviso>}

							<Boton
								texto="Entrar"
								iconoFinal="arrow-forward"
								cargando={enviando}
								onPress={() => void enviar()}
							/>
						</View>

						<Texto
							variante="pequeno"
							style={[estilos.pie, { paddingBottom: huecos.bottom + ESPACIO.l }]}
						>
							Solo para el equipo de Teselia
						</Texto>
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</View>
	)
}

const estilos = StyleSheet.create({
	base: { flex: 1 },
	contenido: { flexGrow: 1 },
	franja: {
		paddingHorizontal: ESPACIO.l,
		paddingBottom: ESPACIO.xxl + ESPACIO.xl,
		gap: ESPACIO.xl + ESPACIO.s,
		overflow: 'hidden',
	},
	filigrana: {
		position: 'absolute',
		width: 340,
		height: 340,
		right: -90,
		bottom: -70,
		opacity: 0.07,
	},
	saludo: { gap: ESPACIO.s, maxWidth: 420 },
	hojaFondo: { flex: 1, paddingHorizontal: ESPACIO.m + ESPACIO.xs },
	hoja: {
		marginTop: -(ESPACIO.xxl + ESPACIO.s),
		borderRadius: RADIO.l,
		borderWidth: 1,
		padding: ESPACIO.l,
		gap: ESPACIO.l - ESPACIO.xs,
		width: '100%',
		maxWidth: 480,
		alignSelf: 'center',
	},
	encabezado: { gap: ESPACIO.xs },
	pie: { textAlign: 'center', marginTop: 'auto', paddingTop: ESPACIO.l },
})
