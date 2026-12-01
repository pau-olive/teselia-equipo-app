import { useRouter } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { avisarAusencia } from '@/api/practicas'
import { etiquetaDia, hoyMadrid } from '@/practicas/formato'
import { SelectorDia } from '@/practicas/selector-dia'
import { Aviso, Boton, Campo, Pantalla, Tarjeta } from '@/ui'

// tell the responsable you will not come (or did not come) one day, with the reason
export default function AvisarAusencia() {
	const router = useRouter()
	const alturaCabecera = useHeaderHeight()
	const [dia, setDia] = useState(hoyMadrid())
	const [motivo, setMotivo] = useState('')
	const [errorMotivo, setErrorMotivo] = useState<string | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [enviando, setEnviando] = useState(false)

	const enviar = async () => {
		const limpio = motivo.trim()
		if (limpio === '') {
			setErrorMotivo('Cuenta brevemente el motivo')
			return
		}
		if (enviando) return
		setErrorMotivo(null)
		setEnviando(true)
		setError(null)
		try {
			await avisarAusencia({ fecha: dia, nota: limpio })
			Alert.alert('Aviso enviado', `Tu responsable ya lo sabe: ${etiquetaDia(dia)}.`)
			router.back()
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
			<Pantalla titulo="Avisar de una ausencia">
				<Aviso tono="info">Tu responsable recibirá el aviso con el día y el motivo.</Aviso>
				<Tarjeta relleno="amplio">
					<SelectorDia dia={dia} onCambiar={setDia} />
				</Tarjeta>
				<Campo
					etiqueta="Motivo"
					icono="chatbubble-ellipses-outline"
					placeholder="Ej.: cita médica, examen…"
					value={motivo}
					onChangeText={setMotivo}
					error={errorMotivo}
					multiline
					maxLength={500}
				/>
				{error === null ? null : (
					<View accessibilityLiveRegion="polite">
						<Aviso tono="error" titulo="No se ha enviado">
							{error}
						</Aviso>
					</View>
				)}
				<Boton texto="Enviar aviso" icono="send" cargando={enviando} onPress={() => void enviar()} />
			</Pantalla>
		</KeyboardAvoidingView>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
})
