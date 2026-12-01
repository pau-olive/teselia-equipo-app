import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'

import { FASES_GESTION, faseDe, formatoDia } from '@/ocupas/estados'
import { ALTO_TOQUE, ESPACIO, RADIO, Texto, useColores } from '@/ui'
import { Bolita } from '@/ui/bolita'
import { Hoja } from '@/ui/hoja'

type Props = {
	fase: string | null
	faseEtiqueta?: string | null
	faseColor?: string | null
	// «Desde 12/09/2026» debajo (null en el alta)
	faseAt?: string | null
	// guarda la fase; la hoja se cierra al terminar
	onElegir: (fase: string) => Promise<void> | void
	// para el alta: «Fase inicial»
	titulo?: string
	compacto?: boolean
}

// selector de la fase de GESTIÓN del ocupa (OcupaGestionFaseSelect de la web): punto de color +
// nombre + flecha; al tocarlo, las 5 fases en una hoja (no se puede dejar sin fase)
export const SelectorFase = ({
	fase,
	faseEtiqueta,
	faseColor,
	faseAt = null,
	onElegir,
	titulo = 'Cambiar estado del ocupa',
	compacto = false,
}: Props) => {
	const colores = useColores()
	const [abierta, setAbierta] = useState(false)
	const [guardando, setGuardando] = useState<string | null>(null)
	const actual = faseDe(fase, faseEtiqueta, faseColor)
	const desde = formatoDia(faseAt)

	const elegir = async (valor: string) => {
		if (guardando !== null) return
		if (valor === fase) {
			setAbierta(false)
			return
		}
		setGuardando(valor)
		try {
			await onElegir(valor)
		} finally {
			setGuardando(null)
			setAbierta(false)
		}
	}

	return (
		<View style={estilos.envoltorio}>
			<Pressable
				onPress={() => setAbierta(true)}
				accessibilityRole="button"
				accessibilityLabel={`${titulo}: ${actual?.etiqueta ?? 'sin fase'}`}
				style={({ pressed }) => [
					estilos.disparador,
					compacto && estilos.compacto,
					{
						backgroundColor: pressed ? colores.superficieSuave : colores.tarjeta,
						borderColor: colores.bordeFuerte,
					},
				]}
			>
				<Bolita color={actual?.color ?? null} tamano={compacto ? 12 : 14} />
				<Texto variante="fuerte" numberOfLines={1} style={estilos.flex}>
					{actual?.etiqueta ?? 'Sin fase'}
				</Texto>
				<Ionicons name="chevron-down" size={20} color={colores.textoSuave} />
			</Pressable>
			{desde === null ? null : <Texto variante="pequeno">{`Desde ${desde}`}</Texto>}

			<Hoja visible={abierta} onCerrar={() => setAbierta(false)} titulo={titulo}>
				<View style={[estilos.opciones, { backgroundColor: colores.tarjeta, borderColor: colores.borde }]}>
					{FASES_GESTION.map((f, i) => {
						const elegida = f.valor === fase
						return (
							<Pressable
								key={f.valor}
								onPress={() => void elegir(f.valor)}
								disabled={guardando !== null}
								accessibilityRole="radio"
								accessibilityState={{ selected: elegida }}
								style={({ pressed }) => [
									estilos.opcion,
									i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colores.borde },
									{ backgroundColor: pressed || elegida ? colores.superficieSuave : 'transparent' },
								]}
							>
								<Bolita color={f.color} tamano={18} />
								<View style={estilos.flex}>
									<Texto variante="pequeno">{`Fase ${i + 1}`}</Texto>
									<Texto variante={elegida ? 'fuerte' : 'normal'}>{f.etiqueta}</Texto>
								</View>
								{guardando === f.valor ? (
									<ActivityIndicator color={colores.primario} />
								) : elegida ? (
									<Ionicons name="checkmark-circle" size={26} color={colores.primario} />
								) : null}
							</Pressable>
						)
					})}
				</View>
			</Hoja>
		</View>
	)
}

const estilos = StyleSheet.create({
	envoltorio: { gap: ESPACIO.xs, alignSelf: 'stretch' },
	disparador: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 2,
		minHeight: ALTO_TOQUE,
		paddingHorizontal: ESPACIO.m,
		borderWidth: 1,
		borderRadius: RADIO.s,
	},
	compacto: { minHeight: 48, paddingHorizontal: ESPACIO.s + 4 },
	flex: { flex: 1 },
	opciones: { borderWidth: 1, borderRadius: RADIO.m, overflow: 'hidden' },
	opcion: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.m,
		minHeight: ALTO_TOQUE + 8,
		paddingHorizontal: ESPACIO.m,
		paddingVertical: ESPACIO.s,
	},
})
