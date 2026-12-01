import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Texto } from '@/ui/texto'
import { ESPACIO, RADIO, useColores } from '@/ui/tema'

import type { ReactNode } from 'react'

type Props = {
	visible: boolean
	onCerrar: () => void
	titulo: string
	// línea gris bajo el título (opcional)
	subtitulo?: string
	children: ReactNode
}

// hoja que sube desde abajo con un velo detrás: elegir una opción (fase, estado…) sin salir de la
// pantalla. Tocar el velo o «atrás» la cierra. Se importa desde '@/ui/hoja'.
export const Hoja = ({ visible, onCerrar, titulo, subtitulo, children }: Props) => {
	const colores = useColores()
	const margen = useSafeAreaInsets()
	return (
		<Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
			<View style={estilos.fondo}>
				<Pressable
					style={StyleSheet.absoluteFill}
					onPress={onCerrar}
					accessibilityRole="button"
					accessibilityLabel="Cerrar"
				/>
				<View
					style={[
						estilos.hoja,
						{ backgroundColor: colores.fondo, paddingBottom: margen.bottom + ESPACIO.l },
					]}
				>
					<ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
						<View style={[estilos.asa, { backgroundColor: colores.bordeFuerte }]} />
						<View style={estilos.titulos}>
							<Texto variante="subtitulo" accessibilityRole="header">
								{titulo}
							</Texto>
							{subtitulo === undefined ? null : <Texto variante="pequeno">{subtitulo}</Texto>}
						</View>
						{children}
					</ScrollView>
				</View>
			</View>
		</Modal>
	)
}

const estilos = StyleSheet.create({
	// velo oscuro detrás de la hoja (igual en claro y oscuro, como HojaResultado)
	fondo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
	hoja: { borderTopLeftRadius: RADIO.l, borderTopRightRadius: RADIO.l, maxHeight: '88%' },
	contenido: { paddingHorizontal: ESPACIO.m + ESPACIO.xs, paddingTop: ESPACIO.s, gap: ESPACIO.m },
	asa: { alignSelf: 'center', width: 44, height: 5, borderRadius: RADIO.total, marginBottom: ESPACIO.xs },
	titulos: { gap: 2 },
})
