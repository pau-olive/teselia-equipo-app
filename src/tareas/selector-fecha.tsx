import DateTimePicker from '@expo/ui/community/datetime-picker'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'

import { aDia, aFecha, estaVencida, textoVence } from '@/tareas/fechas'
import { ALTO_TOQUE, Boton, ESPACIO, RADIO, Seccion, Texto, useColores, useEsOscuro } from '@/ui'

import type { ComponentProps } from 'react'

type Props = {
	// "YYYY-MM-DD" / iso, or null when the task has no date
	vence: string | null
	onCambiar: (dia: Date) => void
	onQuitar: () => void
}

const enDias = (dias: number): Date => {
	const hoy = new Date()
	return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias)
}

type Atajo = { texto: string; icono: ComponentProps<typeof Ionicons>['name']; dias: number | null }

// one tap for the usual dates; «Otro día» opens the native calendar
const ATAJOS: Atajo[] = [
	{ texto: 'Hoy', icono: 'today-outline', dias: 0 },
	{ texto: 'Mañana', icono: 'sunny-outline', dias: 1 },
	{ texto: 'Otro día', icono: 'calendar-outline', dias: null },
]

// native date picker: android opens its dialog, ios shows the calendar inline under the buttons
export const SelectorFecha = ({ vence, onCambiar, onQuitar }: Props) => {
	const colores = useColores()
	const esOscuro = useEsOscuro()
	const [abierto, setAbierto] = useState(false)
	const valor = (vence === null ? null : aFecha(vence)) ?? new Date()
	const esAndroid = Platform.OS === 'android'
	const diaElegido = vence === null ? null : aDia(valor)
	const vencida = vence !== null && estaVencida(vence)

	const activo = (atajo: Atajo): boolean => {
		if (diaElegido === null) return atajo.dias === null && abierto
		if (atajo.dias === null) return ATAJOS.every(a => a.dias === null || aDia(enDias(a.dias)) !== diaElegido)
		return aDia(enDias(atajo.dias)) === diaElegido
	}

	return (
		<Seccion titulo="Cuándo">
			<View style={estilos.atajos}>
				{ATAJOS.map(atajo => {
					const elegido = activo(atajo)
					return (
						<Pressable
							key={atajo.texto}
							onPress={() => {
								if (atajo.dias === null) setAbierto(a => !a)
								else {
									setAbierto(false)
									onCambiar(enDias(atajo.dias))
								}
							}}
							accessibilityRole="button"
							accessibilityState={{ selected: elegido }}
							accessibilityLabel={atajo.texto}
							style={({ pressed }) => [
								estilos.atajo,
								{
									backgroundColor: elegido
										? colores.primarioSuave
										: pressed
											? colores.superficieSuave
											: colores.tarjeta,
									borderColor: elegido ? colores.primario : colores.bordeFuerte,
								},
								pressed && estilos.pulsado,
							]}
						>
							<Ionicons
								name={atajo.icono}
								size={22}
								color={elegido ? colores.primario : colores.textoSuave}
							/>
							<Texto
								variante="fuerte"
								numberOfLines={1}
								style={{ color: elegido ? colores.primario : colores.texto }}
							>
								{atajo.texto}
							</Texto>
						</Pressable>
					)
				})}
			</View>

			{abierto ? (
				<DateTimePicker
					value={valor}
					mode="date"
					display={esAndroid ? 'default' : 'inline'}
					presentation="dialog"
					accentColor={colores.primario}
					themeVariant={esOscuro ? 'dark' : 'light'}
					locale="es_ES"
					positiveButton={{ label: 'Aceptar' }}
					negativeButton={{ label: 'Cancelar' }}
					onValueChange={(_evento, dia) => {
						onCambiar(dia)
						// ios keeps the inline calendar open until «Listo»
						if (esAndroid) setAbierto(false)
					}}
					onDismiss={() => setAbierto(false)}
				/>
			) : null}
			{abierto && !esAndroid ? (
				<Boton texto="Listo" icono="checkmark" variante="secundario" onPress={() => setAbierto(false)} />
			) : null}

			{vence === null ? (
				<Texto variante="pequeno">Opcional: puedes dejarla sin fecha.</Texto>
			) : (
				<View
					style={[
						estilos.elegida,
						{
							backgroundColor: vencida ? colores.peligroSuave : colores.tarjeta,
							borderColor: vencida ? colores.peligro : colores.borde,
						},
					]}
				>
					<View
						style={[
							estilos.icono,
							{ backgroundColor: vencida ? colores.tarjeta : colores.primarioSuave },
						]}
					>
						<Ionicons
							name={vencida ? 'alert-circle' : 'calendar'}
							size={22}
							color={vencida ? colores.peligro : colores.primario}
						/>
					</View>
					<View style={estilos.textos}>
						<Texto variante="fuerte" style={vencida ? { color: colores.peligro } : undefined}>
							{textoVence(vence)}
						</Texto>
						{vencida ? (
							<Texto variante="pequeno" style={{ color: colores.peligro }}>
								Esta fecha ya ha pasado
							</Texto>
						) : null}
					</View>
					<Pressable
						onPress={() => {
							setAbierto(false)
							onQuitar()
						}}
						accessibilityRole="button"
						accessibilityLabel="Quitar fecha"
						hitSlop={8}
						style={({ pressed }) => [
							estilos.quitar,
							pressed && { backgroundColor: colores.superficieSuave },
						]}
					>
						<Ionicons name="close" size={24} color={colores.textoSuave} />
					</Pressable>
				</View>
			)}
		</Seccion>
	)
}

const estilos = StyleSheet.create({
	atajos: { flexDirection: 'row', gap: ESPACIO.s },
	atajo: {
		flex: 1,
		minHeight: ALTO_TOQUE + ESPACIO.m,
		borderWidth: 1,
		borderRadius: RADIO.s,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 2,
		paddingVertical: ESPACIO.s,
		paddingHorizontal: ESPACIO.xs,
	},
	pulsado: { transform: [{ scale: 0.98 }] },
	elegida: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m - ESPACIO.xs,
		minHeight: ALTO_TOQUE + 8,
		borderWidth: 1,
		borderRadius: RADIO.m,
		paddingLeft: ESPACIO.m - ESPACIO.xs,
		paddingVertical: ESPACIO.s,
	},
	icono: {
		width: 40,
		height: 40,
		borderRadius: RADIO.s + 4,
		alignItems: 'center',
		justifyContent: 'center',
	},
	textos: { flex: 1, gap: 2 },
	quitar: {
		width: ALTO_TOQUE,
		height: ALTO_TOQUE,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
