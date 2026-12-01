import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native'

import { marcarEstadoActivo } from '@/api/ocupas'
import { ESTADOS_MARCA, formatoDia, formatoFecha } from '@/ocupas/estados'
import { ALTO_TOQUE, ESPACIO, RADIO, Texto, useColores } from '@/ui'
import { Bolita } from '@/ui/bolita'
import { Hoja } from '@/ui/hoja'

import type { MarcaActivo } from '@/api/ocupas'

type PropsMarcas = {
	activoId: string
	marcas: MarcaActivo[]
	onCambio: (activoId: string, marcas: MarcaActivo[]) => void
}

const orden = (m: MarcaActivo): number => ESTADOS_MARCA.findIndex(e => e.valor === m.estado)

// marcar / desmarcar en optimista (como la web): se pinta al momento, luego lo que diga el
// servidor; si falla, vuelve a lo de antes. Una escritura a la vez.
const useMarcar = ({ activoId, marcas, onCambio }: PropsMarcas) => {
	const [pendiente, setPendiente] = useState<string | null>(null)
	const alternar = async (estado: string) => {
		if (pendiente !== null) return
		const marcado = marcas.some(m => m.estado === estado)
		const antes = marcas
		const optimista = marcado
			? marcas.filter(m => m.estado !== estado)
			: [...marcas, { estado, marcadoAt: new Date().toISOString() }].sort((a, b) => orden(a) - orden(b))
		setPendiente(estado)
		onCambio(activoId, optimista)
		try {
			const servidor = await marcarEstadoActivo(activoId, estado, !marcado)
			if (servidor !== null) onCambio(activoId, servidor)
		} catch {
			onCambio(activoId, antes)
			Alert.alert('No se pudo guardar el estado')
		} finally {
			setPendiente(null)
		}
	}
	return { pendiente, alternar }
}

// «Estado del activo» de la ficha del ocupa (OcupaMarcasCell de la web): los 5 estados como
// chips grandes; marcado = relleno de su color con la fecha; sin marcar = contorno tenue
export const MarcasChips = (props: PropsMarcas) => {
	const colores = useColores()
	const { pendiente, alternar } = useMarcar(props)
	return (
		<View style={estilos.chips}>
			{ESTADOS_MARCA.map(e => {
				const marca = props.marcas.find(m => m.estado === e.valor)
				const dia = formatoDia(marca?.marcadoAt ?? null)
				return (
					<Pressable
						key={e.valor}
						onPress={() => void alternar(e.valor)}
						disabled={pendiente !== null}
						accessibilityRole="checkbox"
						accessibilityState={{ checked: marca !== undefined }}
						accessibilityLabel={`${e.etiqueta}${marca === undefined ? ', no marcado' : ', marcado'}`}
						style={({ pressed }) => [
							estilos.chip,
							marca === undefined
								? { borderColor: colores.bordeFuerte, backgroundColor: pressed ? colores.superficieSuave : colores.tarjeta }
								: { borderColor: e.borde, backgroundColor: e.color },
							pressed && marca !== undefined && { opacity: 0.8 },
						]}
					>
						{pendiente === e.valor ? (
							<ActivityIndicator size="small" color={marca === undefined ? colores.textoSuave : e.sobre} />
						) : marca === undefined ? (
							<Bolita color={e.color} borde={e.borde} tamano={12} apagada />
						) : null}
						<Texto
							style={[
								estilos.textoChip,
								{ color: marca === undefined ? colores.textoSuave : e.sobre },
								marca !== undefined && estilos.marcado,
							]}
						>
							{e.etiqueta}
						</Texto>
						{dia === null ? null : (
							<Texto style={[estilos.textoChip, estilos.fecha, { color: e.sobre }]}>{dia}</Texto>
						)}
					</Pressable>
				)
			})}
		</View>
	)
}

// fila del popup del mapa de Ruta (appendOcupaRow de la web): los 5 estados en miniatura,
// apagados los no marcados; al tocarla, el panel para marcar (OcupaEstadoPanel)
export const FilaEstadoOcupacion = (props: PropsMarcas) => {
	const colores = useColores()
	const [abierta, setAbierta] = useState(false)
	const { pendiente, alternar } = useMarcar(props)
	return (
		<>
			<Pressable
				onPress={() => setAbierta(true)}
				accessibilityRole="button"
				accessibilityLabel="Estado de ocupación"
				style={({ pressed }) => [
					estilos.fila,
					{ borderColor: colores.borde, backgroundColor: pressed ? colores.superficieSuave : colores.tarjeta },
				]}
			>
				<View style={estilos.puntos}>
					{ESTADOS_MARCA.map(e => (
						<Bolita
							key={e.valor}
							color={e.color}
							borde={e.borde}
							tamano={14}
							apagada={!props.marcas.some(m => m.estado === e.valor)}
						/>
					))}
				</View>
				<Texto variante="suave" style={estilos.flex} numberOfLines={2}>
					Estado de ocupación
				</Texto>
				<Ionicons name="chevron-forward" size={20} color={colores.textoSuave} />
			</Pressable>

			<Hoja visible={abierta} onCerrar={() => setAbierta(false)} titulo="Estado de ocupación">
				<View style={[estilos.panel, { backgroundColor: colores.tarjeta, borderColor: colores.borde }]}>
					{ESTADOS_MARCA.map((e, i) => {
						const marca = props.marcas.find(m => m.estado === e.valor)
						const cuando = formatoFecha(marca?.marcadoAt ?? null)
						return (
							<Pressable
								key={e.valor}
								onPress={() => void alternar(e.valor)}
								disabled={pendiente !== null}
								accessibilityRole="checkbox"
								accessibilityState={{ checked: marca !== undefined }}
								style={({ pressed }) => [
									estilos.opcion,
									i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colores.borde },
									pressed && { backgroundColor: colores.superficieSuave },
								]}
							>
								<Bolita color={e.color} borde={e.borde} tamano={20} apagada={marca === undefined} />
								<View style={estilos.flex}>
									<Texto variante={marca === undefined ? 'normal' : 'fuerte'}>{e.etiqueta}</Texto>
									<Texto variante="pequeno">
										{marca === undefined ? 'No marcado' : cuando === null ? 'Marcado' : `Marcado el ${cuando}`}
									</Texto>
								</View>
								<View
									style={[
										estilos.casilla,
										marca === undefined
											? { borderColor: colores.bordeFuerte }
											: { borderColor: colores.primario, backgroundColor: colores.primario },
									]}
								>
									{pendiente === e.valor ? (
										<ActivityIndicator size="small" color={marca === undefined ? colores.primario : colores.sobrePrimario} />
									) : marca === undefined ? null : (
										<Ionicons name="checkmark" size={20} color={colores.sobrePrimario} />
									)}
								</View>
							</Pressable>
						)
					})}
				</View>
			</Hoja>
		</>
	)
}

const estilos = StyleSheet.create({
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	chip: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.xs + 2,
		minHeight: 48,
		paddingHorizontal: ESPACIO.m - 2,
		borderWidth: 1.5,
		borderRadius: RADIO.total,
	},
	textoChip: { fontSize: 16, lineHeight: 21 },
	marcado: { fontWeight: '600' },
	fecha: { opacity: 0.85 },
	fila: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 4,
		minHeight: ALTO_TOQUE - 4,
		paddingHorizontal: ESPACIO.s + 4,
		borderWidth: 1,
		borderRadius: RADIO.s,
	},
	puntos: { flexDirection: 'row', gap: ESPACIO.xs },
	flex: { flex: 1 },
	panel: { borderWidth: 1, borderRadius: RADIO.m, overflow: 'hidden' },
	opcion: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m,
		minHeight: ALTO_TOQUE + 12,
		paddingHorizontal: ESPACIO.m,
		paddingVertical: ESPACIO.s,
	},
	casilla: {
		width: 30,
		height: 30,
		borderRadius: RADIO.s,
		borderWidth: 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
