import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import * as ImagePicker from 'expo-image-picker'
import { useRef, useState } from 'react'
import { Alert, Linking, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ApiError } from '@/api/cliente'
import { subirFotoInvestigacion } from '@/investigacion/subir-foto'
import { Boton, ESPACIO, RADIO, Seccion, Tarjeta, Texto, useColores } from '@/ui'

import type { FotoInvestigacion } from '@/api/investigacion'
import type { FotoElegida } from '@/investigacion/subir-foto'

type Subida = {
	idLocal: string
	foto: FotoElegida
	progreso: number
	error: string | null
}

type Props = {
	activoId: string
	fotos: FotoInvestigacion[]
	// la foto ya subida (si el servidor la devuelve) o null para que la pantalla recargue la lista
	onSubida: (foto: FotoInvestigacion | null) => void
	desactivado?: boolean
}

const COLUMNAS = 3

let contador = 0
const nuevoId = (): string => `local-${Date.now()}-${++contador}`

const aElegida = (a: ImagePicker.ImagePickerAsset): FotoElegida => ({
	uri: a.uri,
	mimeType: a.mimeType ?? null,
	fileSize: a.fileSize ?? null,
	fileName: a.fileName ?? null,
})

// fotos de la visita: cámara o galería, subida con barra de progreso y reintento, miniaturas en rejilla
export const FotosInvestigacion = ({ activoId, fotos, onSubida, desactivado = false }: Props) => {
	const colores = useColores()
	const [subidas, setSubidas] = useState<Subida[]>([])
	const [ancho, setAncho] = useState(0)
	const [vista, setVista] = useState<FotoInvestigacion | null>(null)
	// las fotos suben de una en una (en la calle la cobertura es justa)
	const cola = useRef<Promise<void>>(Promise.resolve())

	const lado = ancho > 0 ? Math.floor((ancho - ESPACIO.s * (COLUMNAS - 1)) / COLUMNAS) : 0

	const actualizar = (idLocal: string, cambio: Partial<Subida>) =>
		setSubidas(s => s.map(x => (x.idLocal === idLocal ? { ...x, ...cambio } : x)))

	const subir = (subida: Subida) => {
		cola.current = cola.current.then(async () => {
			actualizar(subida.idLocal, { progreso: 0, error: null })
			try {
				const foto = await subirFotoInvestigacion(activoId, subida.foto, p =>
					actualizar(subida.idLocal, { progreso: p }),
				)
				setSubidas(s => s.filter(x => x.idLocal !== subida.idLocal))
				onSubida(foto)
			} catch (e) {
				actualizar(subida.idLocal, {
					error: e instanceof ApiError ? e.message : 'No se ha podido subir la foto.',
				})
			}
		})
	}

	const encolar = (elegidas: FotoElegida[]) => {
		const nuevas = elegidas.map(foto => ({ idLocal: nuevoId(), foto, progreso: 0, error: null }))
		setSubidas(s => [...s, ...nuevas])
		nuevas.forEach(subir)
	}

	const sinPermiso = (que: string) =>
		Alert.alert(
			`Sin permiso para ${que}`,
			'Actívalo en los ajustes del móvil para poder añadir fotos a la investigación.',
			[
				{ text: 'Ahora no', style: 'cancel' },
				{ text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
			],
		)

	const hacerFoto = async () => {
		const permiso = await ImagePicker.requestCameraPermissionsAsync()
		if (!permiso.granted) {
			sinPermiso('usar la cámara')
			return
		}
		const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7, exif: false })
		if (!res.canceled) encolar(res.assets.map(aElegida))
	}

	const elegirGaleria = async () => {
		const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync()
		if (!permiso.granted) {
			sinPermiso('ver tus fotos')
			return
		}
		const res = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ['images'],
			allowsMultipleSelection: true,
			selectionLimit: 20,
			quality: 0.7,
			exif: false,
		})
		if (!res.canceled) encolar(res.assets.map(aElegida))
	}

	const descartar = (idLocal: string) => setSubidas(s => s.filter(x => x.idLocal !== idLocal))

	const total = fotos.length + subidas.length
	const subiendo = subidas.filter(s => s.error === null).length

	return (
		<Seccion titulo={total === 0 ? 'Fotos' : `Fotos (${total})`}>
			<Tarjeta>
				<View style={estilos.botones}>
					<Boton
						texto="Hacer foto"
						icono="camera"
						variante="secundario"
						onPress={() => void hacerFoto()}
						desactivado={desactivado}
						style={estilos.flex}
					/>
					<Boton
						texto="Galería"
						icono="images-outline"
						variante="secundario"
						onPress={() => void elegirGaleria()}
						desactivado={desactivado}
						style={estilos.flex}
					/>
				</View>
				{subiendo > 0 ? (
					<Texto variante="pequeno" accessibilityLiveRegion="polite">
						{subiendo === 1 ? 'Subiendo 1 foto…' : `Subiendo ${subiendo} fotos…`} Puedes seguir rellenando.
					</Texto>
				) : null}
				{total === 0 ? (
					<View style={[estilos.vacio, { borderColor: colores.bordeFuerte }]}>
						<Ionicons name="camera-outline" size={32} color={colores.textoSuave} />
						<Texto variante="suave" style={estilos.centrado}>
							Haz fotos de la fachada, el portal, el buzón y todo lo que veas.
						</Texto>
					</View>
				) : (
					<View style={estilos.rejilla} onLayout={e => setAncho(e.nativeEvent.layout.width)}>
						{lado === 0
							? null
							: [
									...fotos.map(f => (
										<Pressable
											key={f.id}
											onPress={() => setVista(f)}
											accessibilityRole="imagebutton"
											accessibilityLabel={f.nota ?? 'Ver foto'}
											style={({ pressed }) => [
												{ width: lado, height: lado },
												pressed && estilos.pulsada,
											]}
										>
											<Image
												source={{ uri: f.url }}
												style={[estilos.miniatura, { backgroundColor: colores.superficieSuave }]}
												contentFit="cover"
												transition={150}
											/>
										</Pressable>
									)),
									...subidas.map(s => (
										<MiniaturaSubiendo
											key={s.idLocal}
											subida={s}
											lado={lado}
											onReintentar={() => subir(s)}
											onDescartar={() => descartar(s.idLocal)}
										/>
									)),
								]}
					</View>
				)}
			</Tarjeta>
			<VisorFoto foto={vista} onCerrar={() => setVista(null)} />
		</Seccion>
	)
}

type PropsSubiendo = {
	subida: Subida
	lado: number
	onReintentar: () => void
	onDescartar: () => void
}

const MiniaturaSubiendo = ({ subida, lado, onReintentar, onDescartar }: PropsSubiendo) => {
	const colores = useColores()
	const fallo = subida.error !== null
	return (
		<View style={{ width: lado, height: lado }}>
			<Image
				source={{ uri: subida.foto.uri }}
				style={[estilos.miniatura, { backgroundColor: colores.superficieSuave }]}
				contentFit="cover"
			/>
			<View style={[estilos.velo, { backgroundColor: colores.sombra }]} />
			{fallo ? (
				<>
					<Pressable
						onPress={onReintentar}
						accessibilityRole="button"
						accessibilityLabel={`Reintentar subir la foto. ${subida.error ?? ''}`}
						style={({ pressed }) => [estilos.centro, pressed && estilos.pulsada]}
					>
						<View style={[estilos.circulo, { backgroundColor: colores.peligro }]}>
							<Ionicons name="refresh" size={24} color={colores.sobrePrimario} />
						</View>
						<Texto variante="pequeno" style={[estilos.textoVelo, { color: colores.sobrePrimario }]}>
							Reintentar
						</Texto>
					</Pressable>
					<Pressable
						onPress={onDescartar}
						accessibilityRole="button"
						accessibilityLabel="Quitar esta foto"
						hitSlop={10}
						style={[estilos.quitar, { backgroundColor: colores.tarjeta }]}
					>
						<Ionicons name="close" size={18} color={colores.texto} />
					</Pressable>
				</>
			) : (
				<View style={estilos.centro} accessibilityLabel={`Subiendo foto, ${Math.round(subida.progreso * 100)} %`}>
					<Texto variante="fuerte" style={{ color: colores.sobrePrimario }}>
						{Math.round(subida.progreso * 100)} %
					</Texto>
					<View style={[estilos.barra, { backgroundColor: colores.sobreCabeceraSuave }]}>
						<View
							style={[
								estilos.relleno,
								{ width: `${Math.max(4, subida.progreso * 100)}%`, backgroundColor: colores.sobrePrimario },
							]}
						/>
					</View>
				</View>
			)}
		</View>
	)
}

const VisorFoto = ({ foto, onCerrar }: { foto: FotoInvestigacion | null; onCerrar: () => void }) => {
	const colores = useColores()
	const insets = useSafeAreaInsets()
	return (
		<Modal visible={foto !== null} animationType="fade" onRequestClose={onCerrar} statusBarTranslucent>
			<View style={[estilos.visor, { backgroundColor: colores.sombra, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
				{foto === null ? null : (
					<Image source={{ uri: foto.url }} style={estilos.grande} contentFit="contain" />
				)}
				{foto?.nota === null || foto?.nota === undefined ? null : (
					<Texto style={[estilos.nota, { color: colores.sobrePrimario }]}>{foto.nota}</Texto>
				)}
				<View style={estilos.cerrar}>
					<Boton texto="Cerrar" icono="close" variante="claro" onPress={onCerrar} />
				</View>
			</View>
		</Modal>
	)
}

const estilos = StyleSheet.create({
	botones: { flexDirection: 'row', gap: ESPACIO.s + 2 },
	flex: { flex: 1, paddingHorizontal: ESPACIO.m },
	vacio: {
		alignItems: 'center',
		gap: ESPACIO.s,
		paddingVertical: ESPACIO.l,
		paddingHorizontal: ESPACIO.m,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderRadius: RADIO.m,
		marginTop: ESPACIO.xs,
	},
	centrado: { textAlign: 'center' },
	rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s, marginTop: ESPACIO.xs },
	miniatura: { width: '100%', height: '100%', borderRadius: RADIO.s },
	pulsada: { opacity: 0.75, transform: [{ scale: 0.97 }] },
	velo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: RADIO.s, opacity: 0.55 },
	centro: {
		position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
		alignItems: 'center',
		justifyContent: 'center',
		gap: ESPACIO.xs + 2,
		padding: ESPACIO.s,
	},
	textoVelo: { fontWeight: '600' },
	circulo: { width: 44, height: 44, borderRadius: RADIO.total, alignItems: 'center', justifyContent: 'center' },
	quitar: {
		position: 'absolute',
		top: ESPACIO.xs,
		right: ESPACIO.xs,
		width: 28,
		height: 28,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	barra: { width: '80%', height: 6, borderRadius: RADIO.total, overflow: 'hidden' },
	relleno: { height: '100%', borderRadius: RADIO.total },
	visor: { flex: 1, justifyContent: 'center' },
	grande: { flex: 1, width: '100%' },
	nota: { paddingHorizontal: ESPACIO.l, paddingTop: ESPACIO.m, textAlign: 'center' },
	cerrar: { padding: ESPACIO.l },
})
