import { StyleSheet, View } from 'react-native'

import { ESPACIO, RADIO, Tarjeta } from '@/ui'
import { Esqueleto } from '@/ui/esqueleto-soporte'

// forma de la lista de incidencias mientras carga por primera vez
export const EsqueletoLista = () => (
	<View style={estilos.lista} accessibilityLabel="Cargando incidencias" accessibilityRole="progressbar">
		{[0, 1, 2].map(i => (
			<Tarjeta key={i}>
				<View style={estilos.fila}>
					<Esqueleto ancho={48} alto={48} radio={RADIO.total} />
					<View style={estilos.columna}>
						<Esqueleto ancho={110} alto={26} radio={RADIO.total} />
						<Esqueleto ancho="85%" alto={22} />
						<Esqueleto ancho="60%" alto={18} />
					</View>
				</View>
			</Tarjeta>
		))}
	</View>
)

// forma de la conversación mientras carga: cabecera y burbujas alternas
export const EsqueletoConversacion = () => (
	<View style={estilos.chat} accessibilityLabel="Cargando conversación" accessibilityRole="progressbar">
		<Tarjeta relleno="amplio">
			<Esqueleto ancho={120} alto={26} radio={RADIO.total} />
			<Esqueleto ancho="80%" alto={30} />
			<Esqueleto ancho="50%" alto={18} />
		</Tarjeta>
		<View style={[estilos.fila, estilos.otra]}>
			<Esqueleto ancho={40} alto={40} radio={RADIO.total} />
			<Esqueleto ancho="62%" alto={72} radio={RADIO.l} />
		</View>
		<View style={estilos.mia}>
			<Esqueleto ancho="55%" alto={56} radio={RADIO.l} />
		</View>
		<View style={[estilos.fila, estilos.otra]}>
			<Esqueleto ancho={40} alto={40} radio={RADIO.total} />
			<Esqueleto ancho="48%" alto={56} radio={RADIO.l} />
		</View>
	</View>
)

const estilos = StyleSheet.create({
	lista: {
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m,
		gap: ESPACIO.m - ESPACIO.xs,
	},
	fila: { flexDirection: 'row', gap: ESPACIO.m, alignItems: 'flex-start' },
	columna: { flex: 1, gap: ESPACIO.s },
	chat: { padding: ESPACIO.m + ESPACIO.xs, gap: ESPACIO.l },
	otra: { alignItems: 'flex-end', gap: ESPACIO.s },
	mia: { alignItems: 'flex-end' },
})
