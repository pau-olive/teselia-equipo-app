import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api'
import { getClienteMovil } from '@/api/clientes'
import { tipoDeActividad, tonoDeFase } from '@/clientes/fase'
import { abrir, fechaCorta, numeroWhatsApp, textoLegible } from '@/clientes/formato'
import { NotasCliente } from '@/clientes/notas'
import { BotonLlamar } from '@/llamadas/BotonLlamar'
import {
	Aviso,
	Boton,
	ESPACIO,
	EstadoError,
	Etiqueta,
	Fila,
	Pantalla,
	RADIO,
	Seccion,
	Tarjeta,
	Texto,
	useColores,
} from '@/ui'
import { Aparecer } from '@/ui/aparecer'
import { Esqueleto } from '@/ui/esqueleto-clientes'
import { Iniciales } from '@/ui/iniciales'

import type { ClienteActividadMovil, ClienteDetalleMovil } from '@/api/clientes'
import type { Href } from 'expo-router'

const ACTIVIDAD_VISIBLE = 10
// la franja azul de la cabecera baja por detrás de la tarjeta de acciones
const SOLAPE = ESPACIO.xl + ESPACIO.s

// franja azul a sangre bajo la barra de arriba, con el cliente en grande
const Cabecera = ({ cliente }: { cliente: ClienteDetalleMovil }) => {
	const colores = useColores()
	const fase = textoLegible(cliente.fase)
	const origen = textoLegible(cliente.origen)
	return (
		<View style={[estilos.franja, { backgroundColor: colores.cabecera }]}>
			<View style={estilos.quien}>
				<Iniciales nombre={cliente.nombre} tamano={72} variante="sobreAzul" />
				<View style={estilos.flex}>
					<Texto
						variante="titulo"
						numberOfLines={2}
						style={{ color: colores.sobreCabecera }}
						accessibilityRole="header"
					>
						{cliente.nombre}
					</Texto>
					<View style={estilos.gestor}>
						<Ionicons name="person-circle-outline" size={18} color={colores.sobreCabeceraSuave} />
						<Texto numberOfLines={1} style={[estilos.flex, { color: colores.sobreCabeceraSuave }]}>
							{cliente.gestor === null || cliente.gestor === '' ? 'Sin gestor' : `Gestor: ${cliente.gestor}`}
						</Texto>
					</View>
				</View>
			</View>
			{fase === null && origen === null ? null : (
				<View style={estilos.etiquetas}>
					{fase === null ? null : <Etiqueta texto={fase} tono={tonoDeFase(cliente.faseCodigo)} punto />}
					{origen === null ? null : <Etiqueta texto={`Origen: ${origen}`} />}
				</View>
			)}
		</View>
	)
}

// Llamar grande (el de llamadas, tal cual) y debajo WhatsApp y Correo lado a lado
const Acciones = ({ cliente }: { cliente: ClienteDetalleMovil }) => {
	const whatsapp = numeroWhatsApp(cliente.telefono)
	const conCorreo = cliente.email !== null && cliente.email !== ''
	return (
		<Tarjeta relleno="amplio" style={estilos.acciones}>
			<BotonLlamar telefono={cliente.telefono} clienteId={cliente.id} nombre={cliente.nombre} />
			{whatsapp === null && !conCorreo ? null : (
				<View style={estilos.filaAcciones}>
					{whatsapp === null ? null : (
						<View style={estilos.flex}>
							<Boton
								texto="WhatsApp"
								icono="logo-whatsapp"
								variante="secundario"
								style={estilos.botonMitad}
								onPress={() => abrir(`https://wa.me/${whatsapp}`, 'No se ha podido abrir WhatsApp.')}
							/>
						</View>
					)}
					{!conCorreo ? null : (
						<View style={estilos.flex}>
							<Boton
								texto="Correo"
								icono="mail-outline"
								variante="secundario"
								style={estilos.botonMitad}
								onPress={() =>
									abrir(`mailto:${cliente.email ?? ''}`, 'No hay ninguna app de correo configurada.')
								}
							/>
						</View>
					)}
				</View>
			)}
		</Tarjeta>
	)
}

const Contacto = ({ cliente }: { cliente: ClienteDetalleMovil }) => {
	const filas = [
		cliente.telefono === null || cliente.telefono === ''
			? null
			: { titulo: cliente.telefono, subtitulo: 'Teléfono', icono: 'call-outline' as const },
		cliente.email === null || cliente.email === ''
			? null
			: { titulo: cliente.email, subtitulo: 'Email', icono: 'mail-outline' as const },
	].filter((f): f is NonNullable<typeof f> => f !== null)
	if (filas.length === 0) return null
	return (
		<Seccion titulo="Contacto">
			<Tarjeta style={estilos.grupo}>
				{filas.map((f, i) => (
					<Fila key={f.subtitulo} {...f} ultima={i === filas.length - 1} />
				))}
			</Tarjeta>
		</Seccion>
	)
}

const PasoActividad = ({ a, ultimo }: { a: ClienteActividadMovil; ultimo: boolean }) => {
	const colores = useColores()
	const tipo = tipoDeActividad(a.tipo, textoLegible(a.tipo))
	const cabeza = [tipo.texto, fechaCorta(a.fecha)].filter(Boolean).join(' · ')
	return (
		<View style={estilos.paso}>
			<View style={estilos.carril}>
				<View style={[estilos.hito, { backgroundColor: colores.primarioSuave }]}>
					<Ionicons name={tipo.icono} size={18} color={colores.primario} />
				</View>
				{ultimo ? null : <View style={[estilos.linea, { backgroundColor: colores.borde }]} />}
			</View>
			<View style={[estilos.flex, estilos.pasoTexto, !ultimo && estilos.pasoSeparado]}>
				{cabeza === '' ? null : <Texto variante="pequeno">{cabeza}</Texto>}
				<Texto>{a.texto}</Texto>
				{a.detalle === undefined || a.detalle === null || a.detalle === '' ? null : (
					<Texto variante="suave">{a.detalle}</Texto>
				)}
			</View>
		</View>
	)
}

// mientras llega la ficha: la misma forma (franja, acciones, bloques) en gris que late
const FichaEsqueleto = () => {
	const colores = useColores()
	return (
		<View>
			<View style={[estilos.franja, { backgroundColor: colores.cabecera }]}>
				<View style={[estilos.quien, estilos.esqueletoSobreAzul]}>
					<Esqueleto ancho={72} alto={72} radio={RADIO.total} color={colores.sobreCabeceraSuave} />
					<View style={[estilos.flex, estilos.huecos]}>
						<Esqueleto ancho="80%" alto={26} color={colores.sobreCabeceraSuave} />
						<Esqueleto ancho="50%" alto={16} color={colores.sobreCabeceraSuave} />
					</View>
				</View>
			</View>
			<View style={estilos.cuerpo}>
				<Tarjeta relleno="amplio" style={estilos.acciones}>
					<Esqueleto alto={56} />
					<View style={estilos.filaAcciones}>
						<Esqueleto alto={56} style={estilos.flex} />
						<Esqueleto alto={56} style={estilos.flex} />
					</View>
				</Tarjeta>
				<Tarjeta variante="plana">
					<Esqueleto ancho="40%" alto={20} />
					<Esqueleto alto={16} />
					<Esqueleto ancho="70%" alto={16} />
				</Tarjeta>
			</View>
		</View>
	)
}

export default function FichaCliente() {
	const { id } = useLocalSearchParams<{ id: string }>()
	const colores = useColores()
	const [cliente, setCliente] = useState<ClienteDetalleMovil | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [recargando, setRecargando] = useState(false)
	const [verToda, setVerToda] = useState(false)

	const cargar = useCallback(
		(esRecarga = false) => {
			if (esRecarga) setRecargando(true)
			setError(null)
			getClienteMovil(id)
				.then(setCliente)
				.catch((e: unknown) =>
					setError(e instanceof ApiError ? e.message : 'No se ha podido cargar. Revisa la conexión.'),
				)
				.finally(() => setRecargando(false))
		},
		[id],
	)

	useEffect(() => cargar(), [cargar])

	if (cliente === null) {
		return (
			<Pantalla titulo="Cliente" scroll={false}>
				{error === null ? (
					<ScrollView scrollEnabled={false} accessibilityLabel="Cargando la ficha">
						<FichaEsqueleto />
					</ScrollView>
				) : (
					<EstadoError mensaje={error} onReintentar={() => cargar()} />
				)}
			</Pantalla>
		)
	}

	const actividad = verToda ? cliente.actividad : cliente.actividad.slice(0, ACTIVIDAD_VISIBLE)
	const masActividad = cliente.actividad.length > ACTIVIDAD_VISIBLE && !verToda

	return (
		<Pantalla titulo="Cliente" scroll={false}>
			<KeyboardAvoidingView
				style={estilos.flex}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				keyboardVerticalOffset={100}
			>
				<ScrollView
					style={estilos.flex}
					contentContainerStyle={estilos.contenido}
					keyboardShouldPersistTaps="handled"
					contentInsetAdjustmentBehavior="automatic"
					refreshControl={
						<RefreshControl
							refreshing={recargando}
							onRefresh={() => cargar(true)}
							tintColor={colores.sobreCabecera}
							colors={[colores.primario]}
							progressBackgroundColor={colores.tarjeta}
						/>
					}
				>
					{/* el azul de la barra sigue por encima al estirar en iPhone */}
					<View style={[estilos.sobreestiro, { backgroundColor: colores.cabecera }]} />
					<Cabecera cliente={cliente} />

					<View style={estilos.cuerpo}>
						<Aparecer>
							<Acciones cliente={cliente} />
						</Aparecer>

						{/* si falla una recarga se sigue viendo la ficha, con el aviso arriba */}
						{error === null ? null : <Aviso tono="error">{error}</Aviso>}

						<Aparecer retraso={60}>
							<Contacto cliente={cliente} />
						</Aparecer>

						<Aparecer retraso={120}>
							<NotasCliente clienteId={cliente.id} notas={cliente.notas} onGuardada={() => cargar()} />
						</Aparecer>

						<Seccion titulo={cliente.activos.length === 0 ? 'Activos' : `Activos (${cliente.activos.length})`}>
							{cliente.activos.length === 0 ? (
								<Texto variante="suave">No tiene activos vinculados.</Texto>
							) : (
								<Tarjeta style={estilos.grupo}>
									{cliente.activos.map((activo, i) => (
										<Fila
											key={activo.id}
											titulo={activo.titulo}
											icono="business-outline"
											ultima={i === cliente.activos.length - 1}
											onPress={() => router.push(`/activos/${encodeURIComponent(activo.id)}` as Href)}
										/>
									))}
								</Tarjeta>
							)}
						</Seccion>

						<Seccion titulo="Actividad">
							{cliente.actividad.length === 0 ? (
								<Texto variante="suave">Sin actividad todavía.</Texto>
							) : (
								<Tarjeta style={estilos.cronologia}>
									{actividad.map((a, i) => (
										<PasoActividad key={a.id} a={a} ultimo={i === actividad.length - 1} />
									))}
								</Tarjeta>
							)}
							{masActividad ? (
								<Boton
									texto="Ver toda la actividad"
									variante="fantasma"
									icono="chevron-down"
									onPress={() => setVerToda(true)}
								/>
							) : null}
						</Seccion>
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</Pantalla>
	)
}

const MARGEN = ESPACIO.m + ESPACIO.xs

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	contenido: { paddingBottom: ESPACIO.xl * 2 },
	sobreestiro: { position: 'absolute', top: -600, left: 0, right: 0, height: 600 },
	franja: {
		paddingHorizontal: MARGEN,
		paddingTop: ESPACIO.s,
		paddingBottom: SOLAPE + ESPACIO.l,
		gap: ESPACIO.m,
	},
	quien: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	gestor: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs + 2, marginTop: 2 },
	etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACIO.s },
	esqueletoSobreAzul: { opacity: 0.35 },
	huecos: { gap: ESPACIO.s },
	cuerpo: { paddingHorizontal: MARGEN, marginTop: -SOLAPE, gap: ESPACIO.m },
	acciones: { gap: ESPACIO.s + 4 },
	filaAcciones: { flexDirection: 'row', gap: ESPACIO.s + 4 },
	botonMitad: { paddingHorizontal: ESPACIO.s },
	grupo: { padding: 0, gap: 0, overflow: 'hidden' },
	paso: { flexDirection: 'row', gap: ESPACIO.s + 4 },
	carril: { alignItems: 'center' },
	hito: {
		width: 36,
		height: 36,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	linea: { flex: 1, width: 2, marginVertical: ESPACIO.xs },
	cronologia: { gap: 0 },
	pasoTexto: { gap: 2, paddingTop: ESPACIO.xs },
	pasoSeparado: { paddingBottom: ESPACIO.m },
})
