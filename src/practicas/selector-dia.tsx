import Ionicons from '@expo/vector-icons/Ionicons'
import DateTimePicker from '@expo/ui/community/datetime-picker'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'

import { etiquetaDia, hoyMadrid, sumarDias } from '@/practicas/formato'
import { ALTO_TOQUE, Boton, ESPACIO, RADIO, TAMANO, Texto, useColores, useEsOscuro } from '@/ui'

type Props = {
	// «YYYY-MM-DD» in Spain's calendar
	dia: string
	onCambiar: (dia: string) => void
}

const dos = (n: number): string => String(n).padStart(2, '0')

// the picker hands back a local date: keep its calendar day as is
const aClave = (fecha: Date): string =>
	`${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`

const deClave = (clave: string): Date => {
	const [a, m, d] = clave.split('-').map(Number)
	return new Date(a ?? 1970, (m ?? 1) - 1, d ?? 1)
}

// «Hoy» / «Mañana» in one tap, any other day with the native calendar
export const SelectorDia = ({ dia, onCambiar }: Props) => {
	const colores = useColores()
	const esOscuro = useEsOscuro()
	const [abierto, setAbierto] = useState(false)
	const esAndroid = Platform.OS === 'android'
	const hoy = hoyMadrid()
	const rapidos = [
		{ texto: 'Hoy', valor: hoy, icono: 'today-outline' },
		{ texto: 'Mañana', valor: sumarDias(hoy, 1), icono: 'sunny-outline' },
	] as const
	const esOtro = !rapidos.some(r => r.valor === dia)

	return (
		<View style={estilos.bloque}>
			<Texto variante="subtitulo">¿Qué día?</Texto>
			<View style={estilos.fila}>
				{rapidos.map(r => {
					const activo = r.valor === dia
					return (
						<Pressable
							key={r.valor}
							onPress={() => onCambiar(r.valor)}
							accessibilityRole="button"
							accessibilityState={{ selected: activo }}
							style={({ pressed }) => [
								estilos.chip,
								{
									backgroundColor: activo
										? colores.primario
										: pressed
											? colores.superficieSuave
											: colores.tarjeta,
									borderColor: activo ? colores.primario : colores.bordeFuerte,
								},
								pressed && estilos.pulsado,
							]}
						>
							<Ionicons
								name={activo ? 'checkmark-circle' : r.icono}
								size={22}
								color={activo ? colores.sobrePrimario : colores.primario}
							/>
							<Texto style={[estilos.textoChip, { color: activo ? colores.sobrePrimario : colores.texto }]}>
								{r.texto}
							</Texto>
						</Pressable>
					)
				})}
			</View>
			<Boton
				texto={esOtro ? etiquetaDia(dia) : 'Otro día'}
				icono="calendar-outline"
				variante="secundario"
				onPress={() => setAbierto(a => !a)}
			/>
			{abierto ? (
				<DateTimePicker
					value={deClave(dia)}
					mode="date"
					display={esAndroid ? 'default' : 'inline'}
					presentation="dialog"
					accentColor={colores.primario}
					themeVariant={esOscuro ? 'dark' : 'light'}
					locale="es_ES"
					positiveButton={{ label: 'Aceptar' }}
					negativeButton={{ label: 'Cancelar' }}
					onValueChange={(_evento, fecha) => {
						onCambiar(aClave(fecha))
						if (esAndroid) setAbierto(false)
					}}
					onDismiss={() => setAbierto(false)}
				/>
			) : null}
			{abierto && !esAndroid ? (
				<Boton texto="Listo" icono="checkmark" onPress={() => setAbierto(false)} />
			) : null}
			{esOtro ? null : (
				<Texto variante="suave" accessibilityLiveRegion="polite">
					{etiquetaDia(dia)}
				</Texto>
			)}
		</View>
	)
}

const estilos = StyleSheet.create({
	bloque: { gap: ESPACIO.s, alignSelf: 'stretch' },
	fila: { flexDirection: 'row', gap: ESPACIO.s },
	chip: {
		flex: 1,
		minHeight: ALTO_TOQUE,
		borderRadius: RADIO.total,
		borderWidth: 1,
		flexDirection: 'row',
		gap: ESPACIO.s,
		alignItems: 'center',
		justifyContent: 'center',
	},
	textoChip: { fontSize: TAMANO.grande, fontWeight: '600' },
	pulsado: { transform: [{ scale: 0.97 }] },
})
