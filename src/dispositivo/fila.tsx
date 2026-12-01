import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { useEstadoDispositivo } from '@/dispositivo/dispositivo'
import { NombreDispositivoModal } from '@/dispositivo/nombre-modal'
import { ESPACIO, Tarjeta, Texto, useColores } from '@/ui'

// «Este dispositivo»: su nombre (se toca para cambiarlo) y si las llamadas del PC suenan en este móvil
export const FilaEsteDispositivo = () => {
	const colores = useColores()
	const { paraLlamar, nombre } = useEstadoDispositivo()
	const [editando, setEditando] = useState(false)
	if (nombre === null) return null
	return (
		<>
			<Tarjeta onPress={() => setEditando(true)}>
				<View style={estilos.fila}>
					<Ionicons
						name={paraLlamar ? 'phone-portrait' : 'phone-portrait-outline'}
						size={22}
						color={paraLlamar ? colores.primario : colores.textoSuave}
					/>
					<View style={estilos.textos}>
						<Texto variante="subtitulo">Este dispositivo · {nombre}</Texto>
						<Texto variante="pequeno">
							{paraLlamar === null
								? 'Toca para cambiar el nombre del móvil.'
								: paraLlamar
									? 'Las llamadas del PC suenan en este móvil.'
									: 'Las llamadas del PC suenan en otro dispositivo: cámbialo en la web, Sistema › Dispositivos.'}
						</Texto>
					</View>
					<Ionicons name="create-outline" size={20} color={colores.textoSuave} />
				</View>
			</Tarjeta>
			<NombreDispositivoModal visible={editando} onCerrar={() => setEditando(false)} />
		</>
	)
}

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	textos: { flex: 1, gap: 2 },
})
