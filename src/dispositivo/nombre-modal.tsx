import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, View } from 'react-native'

import { useSesion } from '@/auth/sesion'
import { ENTORNO } from '@/config/entorno'
import {
	guardarNombreDispositivo,
	nombrePropuesto,
	useEstadoDispositivo,
} from '@/dispositivo/dispositivo'
import { Boton, Campo, ESPACIO, RADIO, Texto, useColores } from '@/ui'

// «¿Cómo se llama este móvil?»: un campo y Guardar. sale la primera vez tras entrar (si no hay nombre
// guardado) y al tocar «Este dispositivo» en Más › Grabaciones para cambiarlo
export const NombreDispositivoModal = ({
	visible,
	onCerrar,
}: {
	visible: boolean
	onCerrar?: () => void
}) => {
	const colores = useColores()
	const { nombre } = useEstadoDispositivo()
	const [texto, setTexto] = useState('')
	const [guardando, setGuardando] = useState(false)

	useEffect(() => {
		if (visible) setTexto(nombre ?? nombrePropuesto())
	}, [visible, nombre])

	const guardar = async () => {
		if (texto.trim() === '') return
		setGuardando(true)
		await guardarNombreDispositivo(texto)
		setGuardando(false)
		onCerrar?.()
	}

	return (
		<Modal transparent animationType="fade" visible={visible} onRequestClose={() => onCerrar?.()}>
			<KeyboardAvoidingView
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: ESPACIO.l }}
			>
				<View style={{ backgroundColor: colores.tarjeta, borderRadius: RADIO.l, padding: ESPACIO.l, gap: ESPACIO.m }}>
					<Texto variante="subtitulo">¿Cómo se llama este móvil?</Texto>
					<Texto variante="suave">
						Es el nombre que verás en la web (Sistema › Dispositivos) para elegir en qué móvil suenan las llamadas del
						PC.
					</Texto>
					<Campo
						etiqueta="Nombre del móvil"
						value={texto}
						onChangeText={setTexto}
						placeholder="iPhone de Marta"
						autoFocus
						maxLength={60}
						returnKeyType="done"
						onSubmitEditing={() => void guardar()}
					/>
					<Boton
						texto="Guardar"
						icono="checkmark-outline"
						onPress={() => void guardar()}
						cargando={guardando}
						desactivado={texto.trim() === ''}
					/>
				</View>
			</KeyboardAvoidingView>
		</Modal>
	)
}

// la primera vez tras entrar: si este móvil aún no tiene nombre, se pregunta
export const PreguntarNombreDispositivo = () => {
	const { estado } = useSesion()
	const { sinNombre } = useEstadoDispositivo()
	const [cerrado, setCerrado] = useState(false)
	// the device name only matters for calls from the phone: not asked on web nor in demo mode
	const aplica = Platform.OS !== 'web' && !ENTORNO.DEMO
	return (
		<NombreDispositivoModal visible={aplica && estado === 'dentro' && sinNombre && !cerrado} onCerrar={() => setCerrado(true)} />
	)
}
