import Ionicons from '@expo/vector-icons/Ionicons'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useRef } from 'react'
import { StyleSheet, View } from 'react-native'

import { getMisIncidencias } from '@/api/soporte'
import { EsqueletoLista } from '@/components/soporte/esqueletos'
import { fechaCorta } from '@/components/soporte/fecha'
import { coloresDeEstado, iconoDeEstado, PildoraEstado } from '@/components/soporte/pildora-estado'
import { useListaPaginada } from '@/hooks/use-lista-paginada'
import { Boton, ESPACIO, Lista, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'

import type { IncidenciaResumen } from '@/api/soporte'

// my incidencias with their state and last message; reloads every time the screen comes back
export default function Soporte() {
	const router = useRouter()
	const colores = useColores()
	const lista = useListaPaginada(p => getMisIncidencias(p))

	// the hook already loads on mount: only reload when coming back (e.g. from a conversation)
	const primeraVez = useRef(true)
	const recargarRef = useRef(lista.recargar)
	recargarRef.current = lista.recargar
	useFocusEffect(
		useCallback(() => {
			if (primeraVez.current) {
				primeraVez.current = false
				return
			}
			recargarRef.current()
		}, []),
	)

	const renderItem = (inc: IncidenciaResumen) => {
		const tono = coloresDeEstado(inc.estado, colores)
		return (
			<Tarjeta
				onPress={() => router.push(`/mas/soporte/${inc.id}`)}
				accessibilityLabel={`${inc.asunto}, ${inc.estadoTexto ?? inc.estado}`}
			>
				<View style={estilos.arriba}>
					<View style={[estilos.medallon, { backgroundColor: tono.fondo }]}>
						<Ionicons name={iconoDeEstado(inc.estado)} size={22} color={tono.color} />
					</View>
					<View style={estilos.flex}>
						<PildoraEstado estado={inc.estado} texto={inc.estadoTexto} />
					</View>
					<Texto variante="pequeno">{fechaCorta(inc.fecha)}</Texto>
					<Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
				</View>
				<Texto variante="subtitulo" numberOfLines={2}>
					{inc.asunto}
				</Texto>
				<View style={estilos.ultimo}>
					<Ionicons
						name="chatbubble-ellipses-outline"
						size={18}
						color={colores.textoSuave}
						style={estilos.iconoUltimo}
					/>
					<Texto variante="suave" numberOfLines={2} style={estilos.flex}>
						{inc.ultimoMensaje ?? 'Sin mensajes todavía'}
					</Texto>
				</View>
			</Tarjeta>
		)
	}

	const cabecera = (
		<View style={estilos.cabecera}>
			<Tarjeta variante="destacada" relleno="amplio">
				<View style={estilos.intro}>
					<View style={[estilos.medallonGrande, { backgroundColor: colores.tarjeta }]}>
						<Ionicons name="headset" size={28} color={colores.primario} />
					</View>
					<View style={estilos.flex}>
						<Texto variante="subtitulo">¿Algo no funciona?</Texto>
						<Texto variante="suave">Cuéntanoslo y te contestamos aquí mismo.</Texto>
					</View>
				</View>
				<Boton
					texto="Nueva incidencia"
					icono="add-circle-outline"
					onPress={() => router.push('/mas/soporte/nueva')}
				/>
			</Tarjeta>
			{lista.datos.length > 0 ? (
				<Texto variante="fuerte" style={estilos.titulo}>
					Mis incidencias
				</Texto>
			) : null}
		</View>
	)

	return (
		<Pantalla titulo="Soporte" scroll={false}>
			{lista.cargando && lista.datos.length === 0 && lista.error === null ? (
				<View style={[estilos.flex, { backgroundColor: colores.fondo }]}>
					<View style={estilos.cabeceraSuelta}>{cabecera}</View>
					<EsqueletoLista />
				</View>
			) : (
				<Lista
					{...lista}
					onRecargar={lista.recargar}
					onCargarMas={lista.cargarMas}
					claveDe={inc => inc.id}
					renderItem={renderItem}
					cabecera={cabecera}
					vacio={{
						titulo: 'No tienes incidencias',
						texto: 'Si algo falla en la app, pulsa «Nueva incidencia» y lo miramos.',
						icono: 'checkmark-done-circle-outline',
					}}
				/>
			)}
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	cabecera: { gap: ESPACIO.l, paddingBottom: ESPACIO.xs },
	cabeceraSuelta: { paddingHorizontal: ESPACIO.m + ESPACIO.xs, paddingTop: ESPACIO.m },
	intro: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	medallonGrande: {
		width: 56,
		height: 56,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	titulo: { marginBottom: -ESPACIO.xs },
	medallon: {
		width: 44,
		height: 44,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	arriba: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ESPACIO.s,
	},
	ultimo: { flexDirection: 'row', gap: ESPACIO.s, alignItems: 'flex-start' },
	iconoUltimo: { marginTop: 4 },
})
