import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, View } from 'react-native'

import { ajustarHoras, numeroEs, PASO_HORAS } from '@/practicas/formato'
import { ALTO_TOQUE, ESPACIO, RADIO, TAMANO, Texto, useColores, useSombra } from '@/ui'

type Props = {
	horas: number
	onCambiar: (horas: number) => void
}

type PropsPaso = {
	icono: 'remove' | 'add'
	etiqueta: string
	onPress: () => void
	desactivado: boolean
	// + goes solid blue (the usual move), − soft
	lleno: boolean
}

// usual day lengths, one tap away
const ATAJOS = [4, 5, 6, 8] as const

const BotonPaso = ({ icono, etiqueta, onPress, desactivado, lleno }: PropsPaso) => {
	const colores = useColores()
	const sombra = useSombra('media')
	return (
		<Pressable
			onPress={onPress}
			disabled={desactivado}
			accessibilityRole="button"
			accessibilityLabel={etiqueta}
			accessibilityState={{ disabled: desactivado }}
			hitSlop={8}
			style={({ pressed }) => [
				estilos.paso,
				lleno
					? [{ backgroundColor: pressed ? colores.primarioPulsado : colores.primario }, sombra]
					: { backgroundColor: colores.primarioSuave },
				pressed && estilos.pulsado,
				desactivado && estilos.inactivo,
			]}
		>
			<Ionicons name={icono} size={44} color={lleno ? colores.sobrePrimario : colores.primario} />
		</Pressable>
	)
}

// «−  7,5 h  +»: two huge round buttons in half-hour steps, plus quick picks of usual days
export const SelectorHoras = ({ horas, onCambiar }: Props) => {
	const colores = useColores()
	const menos = () => onCambiar(ajustarHoras(horas - PASO_HORAS))
	const mas = () => onCambiar(ajustarHoras(horas + PASO_HORAS))

	return (
		<View style={estilos.bloque}>
			<View
				style={estilos.fila}
				accessibilityRole="adjustable"
				accessibilityLabel="Horas"
				accessibilityValue={{ text: `${numeroEs(horas)} horas` }}
				accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
				onAccessibilityAction={e => {
					if (e.nativeEvent.actionName === 'increment' && horas < 24) mas()
					if (e.nativeEvent.actionName === 'decrement' && horas > 0) menos()
				}}
			>
				<BotonPaso
					icono="remove"
					etiqueta="Media hora menos"
					onPress={menos}
					desactivado={horas <= 0}
					lleno={false}
				/>
				<View style={estilos.centro}>
					<Texto style={[estilos.valor, { color: colores.texto }]} accessibilityLiveRegion="polite">
						{numeroEs(horas)}
					</Texto>
					<Texto variante="suave">{horas === 1 ? 'hora' : 'horas'}</Texto>
				</View>
				<BotonPaso
					icono="add"
					etiqueta="Media hora más"
					onPress={mas}
					desactivado={horas >= 24}
					lleno
				/>
			</View>

			<View style={estilos.atajos}>
				{ATAJOS.map(h => {
					const activo = h === horas
					return (
						<Pressable
							key={h}
							onPress={() => onCambiar(h)}
							accessibilityRole="button"
							accessibilityLabel={`${h} horas`}
							accessibilityState={{ selected: activo }}
							style={({ pressed }) => [
								estilos.atajo,
								{
									backgroundColor: activo
										? colores.primario
										: pressed
											? colores.superficieSuave
											: colores.tarjeta,
									borderColor: activo ? colores.primario : colores.bordeFuerte,
								},
								pressed && estilos.pulsadoSuave,
							]}
						>
							<Texto
								variante="dato"
								style={{ color: activo ? colores.sobrePrimario : colores.texto }}
							>
								{h} h
							</Texto>
						</Pressable>
					)
				})}
			</View>
		</View>
	)
}

const TAMANO_PASO = ALTO_TOQUE + 28

const estilos = StyleSheet.create({
	bloque: { gap: ESPACIO.l },
	fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACIO.m },
	paso: {
		width: TAMANO_PASO,
		height: TAMANO_PASO,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	centro: { flex: 1, alignItems: 'center' },
	valor: {
		fontSize: TAMANO.tituloGrande * 2,
		lineHeight: TAMANO.tituloGrande * 2 + 8,
		fontWeight: '700',
		letterSpacing: -2,
		fontVariant: ['tabular-nums'],
	},
	atajos: { flexDirection: 'row', gap: ESPACIO.s },
	atajo: {
		flex: 1,
		minHeight: ALTO_TOQUE,
		borderRadius: RADIO.total,
		borderWidth: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},
	pulsado: { transform: [{ scale: 0.94 }] },
	pulsadoSuave: { transform: [{ scale: 0.97 }] },
	inactivo: { opacity: 0.35 },
})
