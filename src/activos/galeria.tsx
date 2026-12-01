import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useRef, useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ESPACIO, RADIO, Texto, useColores } from '@/ui'

import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native'

// más de estos puntos ya no caben: se queda solo el contador «3 / 12»
const MAX_PUNTOS = 8

// fondo translúcido para lo que va encima de una foto (contador, botones)
const velo = (base: string) => `${base}A6`

// galería a sangre de la ficha: se desliza foto a foto, puntos + contador, y al tocar abre el visor
// a pantalla completa
export const Galeria = ({ fotos, titulo }: { fotos: string[]; titulo: string }) => {
	const colores = useColores()
	const { width: ancho } = useWindowDimensions()
	const alto = Math.round((ancho * 3) / 4)
	const [actual, setActual] = useState(0)
	const [visor, setVisor] = useState<number | null>(null)

	if (fotos.length === 0)
		return (
			<View
				style={[
					estilos.sinFotos,
					{ height: Math.round(alto * 0.75), backgroundColor: colores.primarioSuave },
				]}
			>
				<View style={[estilos.medallon, { backgroundColor: colores.tarjeta }]}>
					<Ionicons name="business-outline" size={36} color={colores.primario} />
				</View>
				<Texto variante="suave">Este activo aún no tiene fotos</Texto>
			</View>
		)

	const alDeslizar = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
		setActual(Math.round(e.nativeEvent.contentOffset.x / ancho))

	return (
		<View style={{ height: alto, backgroundColor: colores.superficieSuave }}>
			<FlatList
				data={fotos}
				keyExtractor={(url, i) => `${i}-${url}`}
				horizontal
				pagingEnabled
				showsHorizontalScrollIndicator={false}
				onMomentumScrollEnd={alDeslizar}
				getItemLayout={(_, i) => ({ length: ancho, offset: ancho * i, index: i })}
				initialNumToRender={2}
				windowSize={3}
				renderItem={({ item, index }) => (
					<Pressable
						onPress={() => setVisor(index)}
						accessibilityRole="imagebutton"
						accessibilityLabel={`Foto ${index + 1} de ${fotos.length} de ${titulo}. Toca para verla en grande`}
					>
						<Image
							source={{ uri: item }}
							style={{ width: ancho, height: alto }}
							contentFit="cover"
							transition={250}
						/>
					</Pressable>
				)}
			/>

			<Pressable
				onPress={() => setVisor(actual)}
				accessibilityRole="button"
				accessibilityLabel="Ver fotos a pantalla completa"
				hitSlop={8}
				style={({ pressed }) => [
					estilos.botonFoto,
					{ backgroundColor: velo(colores.sombra) },
					pressed && estilos.pulsado,
				]}
			>
				<Ionicons name="expand-outline" size={22} color={colores.sobreCabecera} />
			</Pressable>

			{fotos.length > 1 ? (
				<View style={[estilos.contador, { backgroundColor: velo(colores.sombra) }]} pointerEvents="none">
					<Ionicons name="images-outline" size={16} color={colores.sobreCabecera} />
					<Texto style={[estilos.textoContador, { color: colores.sobreCabecera }]}>
						{`${actual + 1} / ${fotos.length}`}
					</Texto>
				</View>
			) : null}

			{fotos.length > 1 && fotos.length <= MAX_PUNTOS ? (
				<View style={estilos.puntos} pointerEvents="none">
					<View style={[estilos.pildoraPuntos, { backgroundColor: velo(colores.sombra) }]}>
						{fotos.map((url, i) => (
							<View
								key={`${i}-${url}`}
								style={[
									estilos.punto,
									i === actual
										? [estilos.puntoActivo, { backgroundColor: colores.sobreCabecera }]
										: [estilos.puntoInactivo, { backgroundColor: colores.sobreCabeceraSuave }],
								]}
							/>
						))}
					</View>
				</View>
			) : null}

			<VisorFotos
				fotos={fotos}
				inicio={visor}
				onCerrar={i => {
					setVisor(null)
					setActual(i)
				}}
			/>
		</View>
	)
}

// fotos a pantalla completa sobre fondo oscuro, enteras (sin recortar), deslizando
const VisorFotos = ({
	fotos,
	inicio,
	onCerrar,
}: {
	fotos: string[]
	inicio: number | null
	onCerrar: (ultima: number) => void
}) => {
	const colores = useColores()
	const { width, height } = useWindowDimensions()
	const margenes = useSafeAreaInsets()
	const [actual, setActual] = useState(0)
	const ultima = useRef(0)
	const abierto = inicio !== null

	const cerrar = () => onCerrar(ultima.current)

	return (
		<Modal
			visible={abierto}
			animationType="fade"
			transparent={false}
			statusBarTranslucent
			onShow={() => {
				ultima.current = inicio ?? 0
				setActual(inicio ?? 0)
			}}
			onRequestClose={cerrar}
		>
			<View style={[estilos.visor, { backgroundColor: colores.sombra }]}>
				{abierto ? (
					<FlatList
						data={fotos}
						keyExtractor={(url, i) => `${i}-${url}`}
						horizontal
						pagingEnabled
						showsHorizontalScrollIndicator={false}
						initialScrollIndex={inicio}
						getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
						onMomentumScrollEnd={e => {
							const i = Math.round(e.nativeEvent.contentOffset.x / width)
							ultima.current = i
							setActual(i)
						}}
						windowSize={3}
						renderItem={({ item, index }) => (
							<Image
								source={{ uri: item }}
								style={{ width, height }}
								contentFit="contain"
								transition={200}
								accessibilityLabel={`Foto ${index + 1} de ${fotos.length}`}
							/>
						)}
					/>
				) : null}

				<View style={[estilos.barraVisor, { top: margenes.top + ESPACIO.s }]} pointerEvents="box-none">
					<View style={[estilos.contadorVisor, { backgroundColor: velo(colores.sombra) }]}>
						<Texto style={[estilos.textoContador, { color: colores.sobreCabecera }]}>
							{`${actual + 1} / ${fotos.length}`}
						</Texto>
					</View>
					<Pressable
						onPress={cerrar}
						accessibilityRole="button"
						accessibilityLabel="Cerrar fotos"
						hitSlop={8}
						style={({ pressed }) => [
							estilos.cerrar,
							{ backgroundColor: velo(colores.sombra), borderColor: colores.sobreCabeceraSuave },
							pressed && estilos.pulsado,
						]}
					>
						<Ionicons name="close" size={28} color={colores.sobreCabecera} />
					</Pressable>
				</View>
			</View>
		</Modal>
	)
}

const estilos = StyleSheet.create({
	sinFotos: { alignItems: 'center', justifyContent: 'center', gap: ESPACIO.m },
	medallon: {
		width: 72,
		height: 72,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	botonFoto: {
		position: 'absolute',
		top: ESPACIO.m,
		right: ESPACIO.m,
		width: 44,
		height: 44,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	contador: {
		position: 'absolute',
		right: ESPACIO.m,
		bottom: ESPACIO.l + ESPACIO.m,
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.xs + 2,
		paddingHorizontal: ESPACIO.s + 4,
		paddingVertical: ESPACIO.xs + 2,
		borderRadius: RADIO.total,
	},
	textoContador: { fontSize: 15, lineHeight: 20, fontWeight: '600', fontVariant: ['tabular-nums'] },
	puntos: {
		position: 'absolute',
		left: 0,
		right: 0,
		bottom: ESPACIO.l + ESPACIO.m + 6,
		alignItems: 'center',
	},
	pildoraPuntos: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		paddingHorizontal: ESPACIO.s + 2,
		paddingVertical: ESPACIO.s - 1,
		borderRadius: RADIO.total,
	},
	punto: { height: 7, borderRadius: RADIO.total },
	puntoActivo: { width: 18 },
	puntoInactivo: { width: 7 },
	pulsado: { opacity: 0.75, transform: [{ scale: 0.96 }] },
	visor: { flex: 1 },
	barraVisor: {
		position: 'absolute',
		left: ESPACIO.m,
		right: ESPACIO.m,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
	},
	contadorVisor: {
		paddingHorizontal: ESPACIO.m,
		paddingVertical: ESPACIO.s,
		borderRadius: RADIO.total,
	},
	cerrar: {
		width: 56,
		height: 56,
		borderRadius: RADIO.total,
		borderWidth: 1,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
