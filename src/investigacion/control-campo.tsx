import DateTimePicker from '@expo/ui/community/datetime-picker'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'

import { aDiaIso, aFecha, textoFecha } from '@/investigacion/formato'
import { RETARDO_TEXTO, RETARDO_TOQUE } from '@/investigacion/use-guardado-automatico'
import { ALTO_TOQUE, Boton, Campo, ESPACIO, RADIO, TAMANO, Texto, useColores, useEsOscuro } from '@/ui'

import type { CampoInvestigacion, ValorCampo } from '@/api/investigacion'

type Props = {
	campo: CampoInvestigacion
	valor: ValorCampo
	onCambiar: (valor: ValorCampo, retardo: number) => void
}

// la misma etiqueta que pinta <Campo>, para que todos los controles se lean igual
const Etiqueta = ({ texto }: { texto: string }) => {
	const colores = useColores()
	return <Texto style={[estilos.etiqueta, { color: colores.texto }]}>{texto}</Texto>
}

const aTexto = (v: ValorCampo): string => (v === null || typeof v === 'boolean' ? '' : String(v))

// «12,5» / «12.5» → 12.5 · «» → null · basura → undefined (no se manda hasta que sea un número)
const aNumero = (texto: string): number | null | undefined => {
	const t = texto.trim()
	// con coma, los puntos son de miles («1.250,5»); sin coma, el punto es el decimal («12.5»)
	const limpio = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
	if (limpio === '') return null
	const n = Number(limpio)
	return Number.isFinite(n) ? n : undefined
}

const CampoTexto = ({ campo, valor, onCambiar, largo }: Props & { largo: boolean }) => {
	const [texto, setTexto] = useState(aTexto(valor))
	return (
		<Campo
			etiqueta={campo.etiqueta}
			value={texto}
			multiline={largo}
			placeholder={largo ? 'Escribe aquí lo que veas…' : undefined}
			autoCapitalize="sentences"
			onChangeText={t => {
				setTexto(t)
				onCambiar(t.trim() === '' ? null : t, RETARDO_TEXTO)
			}}
		/>
	)
}

const CampoNumero = ({ campo, valor, onCambiar }: Props) => {
	const [texto, setTexto] = useState(
		typeof valor === 'number' ? String(valor).replace('.', ',') : aTexto(valor),
	)
	const [error, setError] = useState<string | null>(null)
	return (
		<Campo
			etiqueta={campo.etiqueta}
			value={texto}
			keyboardType="decimal-pad"
			inputMode="decimal"
			error={error}
			onChangeText={t => {
				setTexto(t)
				const n = aNumero(t)
				if (n === undefined) {
					setError('Escribe solo números')
					return
				}
				setError(null)
				onCambiar(n, RETARDO_TEXTO)
			}}
		/>
	)
}

// dos botones grandes; tocar el marcado otra vez lo deja sin contestar
const CampoSiNo = ({ campo, valor, onCambiar }: Props) => {
	const elegir = (v: boolean) => onCambiar(valor === v ? null : v, RETARDO_TOQUE)
	return (
		<View style={estilos.bloque}>
			<Etiqueta texto={campo.etiqueta} />
			<View style={estilos.fila} accessibilityRole="radiogroup" accessibilityLabel={campo.etiqueta}>
				<Boton
					texto="Sí"
					icono={valor === true ? 'checkmark-circle' : 'checkmark'}
					variante={valor === true ? 'primario' : 'secundario'}
					onPress={() => elegir(true)}
					style={estilos.mitad}
				/>
				<Boton
					texto="No"
					icono={valor === false ? 'close-circle' : 'close'}
					variante={valor === false ? 'primario' : 'secundario'}
					onPress={() => elegir(false)}
					style={estilos.mitad}
				/>
			</View>
		</View>
	)
}

// opciones como botones grandes en dos columnas (mismo aspecto que Sí / No); la elegida en azul
const CampoOpcion = ({ campo, valor, onCambiar }: Props) => {
	const colores = useColores()
	const opciones = campo.opciones ?? []
	return (
		<View style={estilos.bloque}>
			<Etiqueta texto={campo.etiqueta} />
			<View style={estilos.chips} accessibilityRole="radiogroup" accessibilityLabel={campo.etiqueta}>
				{opciones.map(o => {
					const activa = valor === o.valor
					return (
						<Pressable
							key={o.valor}
							onPress={() => onCambiar(activa ? null : o.valor, RETARDO_TOQUE)}
							accessibilityRole="radio"
							accessibilityState={{ checked: activa }}
							accessibilityLabel={o.etiqueta}
							style={({ pressed }) => [
								estilos.chip,
								{
									backgroundColor: activa
										? pressed
											? colores.primarioPulsado
											: colores.primario
										: pressed
											? colores.superficieSuave
											: colores.tarjeta,
									borderColor: activa ? colores.primario : colores.bordeFuerte,
								},
								pressed && estilos.pulsado,
							]}
						>
							{activa ? <Ionicons name="checkmark-circle" size={22} color={colores.sobrePrimario} /> : null}
							<Texto
								numberOfLines={2}
								style={[
									estilos.textoChip,
									{ color: activa ? colores.sobrePrimario : colores.texto },
								]}
							>
								{o.etiqueta}
							</Texto>
						</Pressable>
					)
				})}
			</View>
		</View>
	)
}

// selector nativo (diálogo en Android, calendario en iPhone) + «Hoy» de un toque
const CampoFecha = ({ campo, valor, onCambiar }: Props) => {
	const colores = useColores()
	const esOscuro = useEsOscuro()
	const [abierto, setAbierto] = useState(false)
	const texto = typeof valor === 'string' ? valor : null
	const fecha = (texto === null ? null : aFecha(texto)) ?? new Date()
	const esAndroid = Platform.OS === 'android'
	const hoy = aDiaIso(new Date())

	return (
		<View style={estilos.bloque}>
			<Etiqueta texto={campo.etiqueta} />
			<View style={estilos.fila}>
				<Boton
					texto={textoFecha(texto) ?? 'Elegir fecha'}
					icono="calendar-outline"
					variante="secundario"
					onPress={() => setAbierto(a => !a)}
					style={estilos.flex}
				/>
				{texto === hoy ? null : (
					<Boton
						texto="Hoy"
						variante="secundario"
						ancho={false}
						onPress={() => onCambiar(hoy, RETARDO_TOQUE)}
					/>
				)}
				{texto === null ? null : (
					<Pressable
						onPress={() => onCambiar(null, RETARDO_TOQUE)}
						accessibilityRole="button"
						accessibilityLabel={`Quitar ${campo.etiqueta}`}
						hitSlop={8}
						style={({ pressed }) => [
							estilos.quitar,
							{ borderColor: colores.bordeFuerte, backgroundColor: pressed ? colores.superficieSuave : colores.tarjeta },
						]}
					>
						<Ionicons name="close" size={24} color={colores.textoSuave} />
					</Pressable>
				)}
			</View>
			{abierto ? (
				<DateTimePicker
					value={fecha}
					mode="date"
					display={esAndroid ? 'default' : 'inline'}
					presentation="dialog"
					accentColor={colores.primario}
					themeVariant={esOscuro ? 'dark' : 'light'}
					locale="es_ES"
					positiveButton={{ label: 'Aceptar' }}
					negativeButton={{ label: 'Cancelar' }}
					onValueChange={(_evento, dia) => {
						onCambiar(aDiaIso(dia), RETARDO_TOQUE)
						if (esAndroid) setAbierto(false)
					}}
					onDismiss={() => setAbierto(false)}
				/>
			) : null}
			{abierto && !esAndroid ? (
				<Boton texto="Listo" icono="checkmark" onPress={() => setAbierto(false)} />
			) : null}
		</View>
	)
}

// fecha + hora (agenda de la visita): el día con el mismo selector y la hora como «HH:MM»;
// se guarda como ISO completo, que es lo que espera el servidor
const dosCifras = (n: number): string => String(n).padStart(2, '0')

const partesDe = (valor: ValorCampo): { dia: string | null; hora: string } => {
	if (typeof valor !== 'string') return { dia: null, hora: '10:00' }
	const d = new Date(valor)
	if (Number.isNaN(d.getTime())) return { dia: null, hora: '10:00' }
	return { dia: aDiaIso(d), hora: `${dosCifras(d.getHours())}:${dosCifras(d.getMinutes())}` }
}

const unir = (dia: string, hora: string): string | null => {
	const m = /^(\d{1,2}):(\d{2})$/.exec(hora.trim())
	const [a, mes, d] = dia.split('-').map(Number)
	if (!m || !a || !mes || !d) return null
	return new Date(a, mes - 1, d, Number(m[1]), Number(m[2])).toISOString()
}

const CampoFechaHora = ({ campo, valor, onCambiar }: Props) => {
	const { dia, hora } = partesDe(valor)
	return (
		<View style={estilos.bloque}>
			<CampoFecha
				campo={campo}
				valor={dia}
				onCambiar={(nuevo, retardo) =>
					onCambiar(typeof nuevo === 'string' ? unir(nuevo, hora) : null, retardo)
				}
			/>
			{dia === null ? null : (
				<CampoTexto
					campo={{ ...campo, etiqueta: 'Hora (HH:MM)', tipo: 'texto' }}
					valor={hora}
					largo={false}
					onCambiar={(nueva, retardo) => {
						const iso = typeof nueva === 'string' ? unir(dia, nueva) : null
						if (iso !== null) onCambiar(iso, retardo)
					}}
				/>
			)}
		</View>
	)
}

// el control grande que toca a cada tipo de campo
export const ControlCampo = (props: Props) => {
	switch (props.campo.tipo) {
		case 'textoLargo':
			return <CampoTexto {...props} largo />
		case 'numero':
			return <CampoNumero {...props} />
		case 'sino':
			return <CampoSiNo {...props} />
		case 'opcion':
			return <CampoOpcion {...props} />
		case 'fecha':
			return <CampoFecha {...props} />
		case 'fechaHora':
			return <CampoFechaHora {...props} />
		default:
			return <CampoTexto {...props} largo={false} />
	}
}

const estilos = StyleSheet.create({
	bloque: { gap: ESPACIO.s, alignSelf: 'stretch' },
	etiqueta: { fontSize: TAMANO.pequeno, lineHeight: 20, fontWeight: '500' },
	fila: { flexDirection: 'row', gap: ESPACIO.s + 2, alignItems: 'center' },
	mitad: { flex: 1 },
	flex: { flex: 1 },
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s + 2 },
	chip: {
		// dos por fila (el hueco entre ellas es ESPACIO.s + 2)
		flexBasis: '47%',
		flexGrow: 1,
		minHeight: ALTO_TOQUE,
		paddingHorizontal: ESPACIO.s + 4,
		borderRadius: RADIO.s,
		borderWidth: 1,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: ESPACIO.xs + 2,
	},
	textoChip: { fontSize: TAMANO.normal, lineHeight: 22, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
	pulsado: { transform: [{ scale: 0.97 }] },
	quitar: {
		width: ALTO_TOQUE,
		height: ALTO_TOQUE,
		borderRadius: RADIO.s,
		borderWidth: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
