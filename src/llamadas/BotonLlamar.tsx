import { useState } from 'react'
import { Alert, Linking } from 'react-native'

import { router } from 'expo-router'
import type { Href } from 'expo-router'

import { confirmarLlamadaSinGrabar } from '@/grabaciones/grabacion-automatica'
import { iniciarLlamada, limpiaTelefono, useLlamadas } from '@/llamadas/llamar'
import { Boton } from '@/ui'

import type { Id } from '@/api'

type Props = {
	telefono: string | null
	// con clienteId la llamada se sigue y al colgar se registra en la ficha; sin él solo se abre el marcador
	clienteId?: Id
	nombre?: string
}

// botón grande «Llamar»: android marca directo por la sim, iphone abre `tel:`; al colgar sale la hoja de resultado
export const BotonLlamar = ({ telefono, clienteId, nombre }: Props) => {
	const { enCurso, pendiente } = useLlamadas()
	const [lanzando, setLanzando] = useState(false)
	const numero = telefono === null ? '' : limpiaTelefono(telefono)
	if (numero === '') return <Boton texto="Sin teléfono" icono="call-outline" desactivado onPress={() => {}} />

	const enLlamadaConEste = enCurso !== null && clienteId !== undefined && enCurso.clienteId === clienteId

	const llamar = async () => {
		if (telefono === null) return
		if (clienteId === undefined) {
			await Linking.openURL(`tel:${numero}`).catch(() =>
				Alert.alert('No se ha podido llamar', 'Este móvil no puede abrir el marcador.'),
			)
			return
		}
		if (!(await confirmarLlamadaSinGrabar(() => router.push('/mas/grabaciones' as Href)))) return
		setLanzando(true)
		try {
			await iniciarLlamada({ clienteId, telefono, nombre: nombre ?? 'el cliente', origen: 'app' })
		} catch (error) {
			Alert.alert('No se ha podido llamar', error instanceof Error ? error.message : undefined)
		} finally {
			setLanzando(false)
		}
	}

	return (
		<Boton
			texto={enLlamadaConEste ? 'En llamada…' : 'Llamar'}
			icono="call"
			onPress={() => void llamar()}
			cargando={lanzando}
			desactivado={enCurso !== null || pendiente !== null}
		/>
	)
}
