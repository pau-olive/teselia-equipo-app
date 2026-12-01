import { useLocalSearchParams, useRouter } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useState } from 'react'
import Ionicons from '@expo/vector-icons/Ionicons'
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api/cliente'
import { apuntarHoras } from '@/api/practicas'
import { ajustarHoras, etiquetaDia, hoyMadrid, horasEs } from '@/practicas/formato'
import { SelectorHoras } from '@/practicas/selector-horas'
import { Aviso, Boton, Campo, ESPACIO, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/

// write down the hours of one day: − / + in half hours (starts at the planned ones) and an optional note
export default function ApuntarHoras() {
	const router = useRouter()
	const colores = useColores()
	const alturaCabecera = useHeaderHeight()
	const params = useLocalSearchParams<{ fecha?: string; horas?: string }>()
	const fecha = params.fecha !== undefined && SOLO_FECHA.test(params.fecha) ? params.fecha : hoyMadrid()
	const inicial = Number(params.horas)
	const [horas, setHoras] = useState(ajustarHoras(Number.isFinite(inicial) ? inicial : 0))
	const [nota, setNota] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [guardando, setGuardando] = useState(false)

	const guardar = async () => {
		if (guardando) return
		setGuardando(true)
		setError(null)
		try {
			const limpia = nota.trim()
			await apuntarHoras({ fecha, horas, ...(limpia === '' ? {} : { nota: limpia }) })
			router.back()
		} catch (e) {
			setError(e instanceof ApiError ? e.message : 'No se han podido guardar. Inténtalo de nuevo.')
			setGuardando(false)
		}
	}

	return (
		<KeyboardAvoidingView
			style={estilos.flex}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			keyboardVerticalOffset={alturaCabecera}
		>
			<Pantalla titulo="Apuntar horas">
				<View style={estilos.dia}>
					<View style={[estilos.medallon, { backgroundColor: colores.primarioSuave }]}>
						<Ionicons name="calendar" size={24} color={colores.primario} />
					</View>
					<View style={estilos.flex}>
						<Texto variante="pequeno">Día</Texto>
						<Texto variante="subtitulo">{etiquetaDia(fecha)}</Texto>
					</View>
				</View>
				<Tarjeta relleno="amplio">
					<Texto variante="suave" style={estilos.centrado}>
						¿Cuántas horas has hecho?
					</Texto>
					<SelectorHoras horas={horas} onCambiar={setHoras} />
				</Tarjeta>
				<Campo
					etiqueta="Nota (opcional)"
					icono="chatbubble-ellipses-outline"
					placeholder="Ej.: salí antes por médico"
					ayuda="La verá tu responsable al validar."
					value={nota}
					onChangeText={setNota}
					multiline
					maxLength={500}
				/>
				{error === null ? null : (
					<View accessibilityLiveRegion="polite">
						<Aviso tono="error" titulo="No se han guardado">
							{error}
						</Aviso>
					</View>
				)}
				<Boton
					texto={`Guardar ${horasEs(horas)}`}
					icono="checkmark"
					cargando={guardando}
					onPress={() => void guardar()}
				/>
			</Pantalla>
		</KeyboardAvoidingView>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	centrado: { textAlign: 'center' },
	dia: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s + 4 },
	medallon: {
		width: 48,
		height: 48,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
