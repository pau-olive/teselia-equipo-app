import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'

import { ApiError, crearTicket } from '@/api'
import { Aviso, Boton, Campo, ESPACIO, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'

// new incidencia: subject + message, one big button
export default function NuevaIncidencia() {
	const router = useRouter()
	const colores = useColores()
	const alturaCabecera = useHeaderHeight()
	const [asunto, setAsunto] = useState('')
	const [mensaje, setMensaje] = useState('')
	const [errores, setErrores] = useState<{ asunto?: string; mensaje?: string }>({})
	const [error, setError] = useState<string | null>(null)
	const [enviando, setEnviando] = useState(false)

	const enviar = async () => {
		const a = asunto.trim()
		const m = mensaje.trim()
		const faltan = {
			asunto: a === '' ? 'Pon un asunto' : undefined,
			mensaje: m === '' ? 'Cuéntanos qué pasa' : undefined,
		}
		setErrores(faltan)
		if (faltan.asunto !== undefined || faltan.mensaje !== undefined) return

		setEnviando(true)
		setError(null)
		try {
			const res = await crearTicket({ asunto: a, mensaje: m })
			// replace: «atrás» from the conversation goes back to the list, not to this form
			router.replace(`/mas/soporte/${res.id}`)
		} catch (e) {
			setError(e instanceof ApiError ? e.message : 'No se ha podido enviar. Inténtalo de nuevo.')
			setEnviando(false)
		}
	}

	return (
		<KeyboardAvoidingView
			style={estilos.flex}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			keyboardVerticalOffset={alturaCabecera}
		>
			<Pantalla titulo="Nueva incidencia">
				<View style={estilos.intro}>
					<View style={[estilos.medallon, { backgroundColor: colores.primarioSuave }]}>
						<Ionicons name="chatbubbles" size={28} color={colores.primario} />
					</View>
					<View style={estilos.flex}>
						<Texto variante="titulo">¿Qué ha pasado?</Texto>
						<Texto variante="suave">Cuéntanoslo y te contestaremos aquí mismo.</Texto>
					</View>
				</View>

				<Tarjeta relleno="amplio">
					<Campo
						etiqueta="Asunto"
						icono="create-outline"
						placeholder="Ej.: No me carga la ficha de un cliente"
						value={asunto}
						onChangeText={setAsunto}
						error={errores.asunto}
						maxLength={200}
						returnKeyType="next"
					/>
					<Campo
						etiqueta="Mensaje"
						placeholder="Explica qué estabas haciendo y qué ha fallado"
						ayuda="Cuanto más detalle (qué pantalla, qué cliente), antes lo arreglamos."
						value={mensaje}
						onChangeText={setMensaje}
						error={errores.mensaje}
						multiline
						maxLength={10000}
					/>
				</Tarjeta>

				{error === null ? null : <Aviso tono="error">{error}</Aviso>}

				<Boton
					texto="Enviar incidencia"
					icono="send"
					cargando={enviando}
					onPress={() => void enviar()}
				/>
			</Pantalla>
		</KeyboardAvoidingView>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	intro: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m, paddingBottom: ESPACIO.xs },
	medallon: {
		width: 56,
		height: 56,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
