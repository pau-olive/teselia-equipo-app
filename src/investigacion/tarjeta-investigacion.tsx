import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { Alert, StyleSheet, View } from 'react-native'

import { estadoVisible, esHecha } from '@/investigacion/estado'
import { abrirComoLlegar, direccionCompleta } from '@/investigacion/formato'
import { Boton, ESPACIO, Etiqueta, RADIO, Tarjeta, Texto, useColores } from '@/ui'

import type { InvestigacionResumen } from '@/api/investigacion'

type Props = {
	item: InvestigacionResumen
	onAbrir: () => void
}

// una visita de la lista: foto grande, estado, dirección y «Cómo llegar»
export const TarjetaInvestigacion = ({ item, onAbrir }: Props) => {
	const colores = useColores()
	const hecha = esHecha(item.estado)
	const estado = estadoVisible(hecha, item.programadaPara)
	const direccion = direccionCompleta(item)
	const acento =
		estado.tono === 'peligro' ? colores.peligro : estado.tono === 'aviso' ? colores.aviso : undefined

	const comoLlegar = () => {
		if (direccion === null) return
		abrirComoLlegar(direccion).catch(() =>
			Alert.alert('No se ha podido abrir el mapa', 'Comprueba que tienes una app de mapas instalada.'),
		)
	}

	return (
		<Tarjeta
			onPress={onAbrir}
			acento={acento}
			accessibilityLabel={`Abrir investigación de ${item.titulo}`}
			style={estilos.tarjeta}
		>
			{item.fotoUrl === null ? (
				<View style={[estilos.foto, estilos.sinFoto, { backgroundColor: colores.superficieSuave }]}>
					<Ionicons name="home-outline" size={40} color={colores.textoSuave} />
				</View>
			) : (
				<Image
					source={{ uri: item.fotoUrl }}
					style={[estilos.foto, { backgroundColor: colores.superficieSuave }]}
					contentFit="cover"
					transition={200}
					accessibilityIgnoresInvertColors
				/>
			)}
			<View style={estilos.cuerpo}>
				<View style={estilos.etiquetas}>
					<Etiqueta texto={estado.texto} tono={estado.tono} punto={estado.tono === 'aviso'} />
					{item.asignadoA === null ? null : (
						<Etiqueta
							texto={typeof item.asignadoA === 'string' ? item.asignadoA : item.asignadoA.nombre}
						/>
					)}
				</View>
				<Texto variante="subtitulo" numberOfLines={2}>
					{item.titulo}
				</Texto>
				{direccion === null ? null : (
					<View style={estilos.linea}>
						<Ionicons name="location-outline" size={20} color={colores.textoSuave} style={estilos.icono} />
						<Texto variante="suave" style={estilos.flex} numberOfLines={2}>
							{direccion}
						</Texto>
					</View>
				)}
				<View style={estilos.botones}>
					{direccion === null ? null : (
						<Boton
							texto="Cómo llegar"
							icono="navigate"
							variante="secundario"
							onPress={comoLlegar}
							style={[estilos.flex, estilos.boton]}
						/>
					)}
					<Boton
						texto={hecha ? 'Ver' : 'Abrir'}
						iconoFinal="arrow-forward"
						variante={hecha ? 'secundario' : 'primario'}
						onPress={onAbrir}
						ancho={direccion === null}
						style={estilos.boton}
					/>
				</View>
			</View>
		</Tarjeta>
	)
}

const estilos = StyleSheet.create({
	tarjeta: { padding: 0, gap: 0, overflow: 'hidden' },
	foto: { width: '100%', height: 150, borderTopLeftRadius: RADIO.m, borderTopRightRadius: RADIO.m },
	sinFoto: { alignItems: 'center', justifyContent: 'center' },
	cuerpo: { padding: ESPACIO.m, gap: ESPACIO.s + 2 },
	etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	linea: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.xs + 2 },
	icono: { marginTop: 3 },
	flex: { flex: 1 },
	boton: { paddingHorizontal: ESPACIO.m },
	botones: { flexDirection: 'row', gap: ESPACIO.s + 2, marginTop: ESPACIO.xs },
})
