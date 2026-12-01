import { useEffect, useState } from 'react'
import { AppState, Modal, Platform, View } from 'react-native'

import { useSesion } from '@/auth/sesion'
import { Boton, ESPACIO, RADIO, Texto, useColores } from '@/ui'

import { TeseliaGrabaciones } from '../../modules/grabaciones'

// aviso único (Android) del soporte remoto de Teselia: el servidor puede ver y controlar el móvil para
// resolver problemas. sin aceptarlo el móvil sigue mandando su estado, pero rechaza las órdenes
export const ConsentimientoControl = () => {
	const { estado } = useSesion()
	const colores = useColores()
	const disponible = Platform.OS === 'android' && TeseliaGrabaciones?.controlAceptado !== undefined
	const [pendiente, setPendiente] = useState(false)

	useEffect(() => {
		if (!disponible || estado !== 'dentro') return
		const leer = () => setPendiente(!(TeseliaGrabaciones?.controlAceptado?.() ?? true))
		leer()
		const sub = AppState.addEventListener('change', e => {
			if (e === 'active') leer()
		})
		return () => sub.remove()
	}, [disponible, estado])

	if (!disponible || estado !== 'dentro' || !pendiente) return null

	const aceptar = () => {
		TeseliaGrabaciones?.fijarControlAceptado?.(true)
		setPendiente(false)
	}

	return (
		<Modal transparent animationType="fade" visible onRequestClose={() => undefined}>
			<View
				style={{
					flex: 1,
					backgroundColor: 'rgba(0,0,0,0.55)',
					justifyContent: 'center',
					padding: ESPACIO.l,
				}}
			>
				<View
					style={{
						backgroundColor: colores.tarjeta,
						borderRadius: RADIO.l,
						padding: ESPACIO.l,
						gap: ESPACIO.m,
					}}
				>
					<Texto variante="subtitulo">Soporte remoto de Teselia</Texto>
					<Texto>
						El servidor de Teselia puede ver y controlar este móvil para resolver problemas: ver la pantalla,
						hacer capturas, tocar, escribir y abrir apps, y recibir el estado de la app (grabación, permisos,
						batería y errores).
					</Texto>
					<Texto variante="suave">
						Mientras esté activo verás la notificación fija «Teselia Equipo · grabación de llamadas y soporte
						remoto activos». Funciona a través del servicio de accesibilidad de Teselia: si lo desactivas, se
						para.
					</Texto>
					<Boton texto="Aceptar" icono="checkmark-outline" onPress={aceptar} />
				</View>
			</View>
		</Modal>
	)
}
