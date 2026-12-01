import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, Animated, LayoutAnimation, StyleSheet, View } from 'react-native'

import { leerNotificaciones } from '@/api'
import { getNotificacionesMovil } from '@/api/notificaciones'
import { useListaPaginada } from '@/hooks/use-lista-paginada'
import { useNoLeidas } from '@/hooks/use-no-leidas'
import { rutaDeAviso } from '@/push/rutas'
import { Boton, ESPACIO, Lista, Pantalla, RADIO, Tarjeta, Texto, useColores } from '@/ui'

import type { NotificacionMovil } from '@/api/notificaciones'
import type { Colores } from '@/ui'
import type { ComponentProps } from 'react'

type NombreIcono = ComponentProps<typeof Ionicons>['name']
type Tono = 'marca' | 'exito' | 'aviso' | 'peligro' | 'neutro'

// icono y color de cada tipo de aviso (tipos de backend-web/src/lib/notifications/constants.ts).
// verde solo para lo positivo de verdad; naranja para lo que pide atención; rojo para riesgos.
const ICONO_POR_TIPO: Record<string, { icono: NombreIcono; tono: Tono }> = {
	lead_assigned: { icono: 'person-add', tono: 'marca' },
	task_assigned: { icono: 'checkbox', tono: 'marca' },
	task_due_soon: { icono: 'alarm', tono: 'aviso' },
	call_proposed: { icono: 'call', tono: 'marca' },
	gestor_call_inactive: { icono: 'call', tono: 'aviso' },
	videocall_response: { icono: 'videocam', tono: 'aviso' },
	availability_confirmed: { icono: 'calendar', tono: 'exito' },
	talk_request: { icono: 'chatbubbles', tono: 'marca' },
	price_request: { icono: 'pricetag', tono: 'marca' },
	asset_offer: { icono: 'flame', tono: 'aviso' },
	asset_contact_request: { icono: 'mail', tono: 'marca' },
	asset_missing_fields: { icono: 'alert-circle', tono: 'aviso' },
	asset_financing_collision: { icono: 'warning', tono: 'peligro' },
	homologacion_completed: { icono: 'shield-checkmark', tono: 'exito' },
	homologacion_activated: { icono: 'key', tono: 'marca' },
	homologacion_24h: { icono: 'hourglass', tono: 'aviso' },
	preferences_completed: { icono: 'options', tono: 'exito' },
	financing_request: { icono: 'cash', tono: 'marca' },
	financing_status_change: { icono: 'cash', tono: 'marca' },
	financing_docs_complete: { icono: 'document-text', tono: 'exito' },
	financing_docs_incomplete: { icono: 'document-text', tono: 'aviso' },
	financing_transferred: { icono: 'swap-horizontal', tono: 'marca' },
	financiero_form_completed: { icono: 'wallet', tono: 'exito' },
	finance_analysis_request: { icono: 'analytics', tono: 'marca' },
	zone_alert: { icono: 'location', tono: 'marca' },
	boe_owner_found: { icono: 'search', tono: 'exito' },
	boe_procurador_escalado: { icono: 'arrow-up-circle', tono: 'aviso' },
	service_alert: { icono: 'warning', tono: 'peligro' },
	pro_lead_interesado: { icono: 'star', tono: 'marca' },
	pro_validacion_aprobada: { icono: 'checkmark-circle', tono: 'exito' },
	pro_validacion_rechazada: { icono: 'close-circle', tono: 'peligro' },
	pro_correo_presentacion: { icono: 'mail-open', tono: 'marca' },
	ingestion_excel_ready: { icono: 'grid', tono: 'exito' },
	social_pieza_lista: { icono: 'film', tono: 'marca' },
	social_palabra_clave: { icono: 'chatbubble-ellipses', tono: 'marca' },
	colaboracion_firmada: { icono: 'ribbon', tono: 'exito' },
	colaboracion_cliente: { icono: 'people', tono: 'marca' },
	soporte_resuelta: { icono: 'help-buoy', tono: 'exito' },
	informe_solicitado: { icono: 'document-text', tono: 'marca' },
	academy_certificate: { icono: 'school', tono: 'exito' },
}

const ICONO_GENERICO = { icono: 'notifications' as NombreIcono, tono: 'neutro' as Tono }

const coloresDeTono = (colores: Colores, tono: Tono): { color: string; fondo: string } =>
	({
		marca: { color: colores.primario, fondo: colores.primarioSuave },
		exito: { color: colores.exito, fondo: colores.exitoSuave },
		aviso: { color: colores.aviso, fondo: colores.avisoSuave },
		peligro: { color: colores.peligro, fondo: colores.peligroSuave },
		neutro: { color: colores.textoSuave, fondo: colores.superficieSuave },
	})[tono]

type Grupo = 'Hoy' | 'Ayer' | 'Antes'

const grupoDe = (iso: string): Grupo => {
	const fecha = new Date(iso)
	if (Number.isNaN(fecha.getTime())) return 'Antes'
	const hoy = new Date()
	if (fecha.toDateString() === hoy.toDateString()) return 'Hoy'
	const ayer = new Date(hoy)
	ayer.setDate(hoy.getDate() - 1)
	if (fecha.toDateString() === ayer.toDateString()) return 'Ayer'
	return 'Antes'
}

// hoy y ayer ya los dice el grupo: solo la hora; antes, el día y la hora
const formatoFecha = (iso: string, grupo: Grupo): string => {
	const fecha = new Date(iso)
	if (Number.isNaN(fecha.getTime())) return ''
	const hora = fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
	if (grupo !== 'Antes') return hora
	const dia = fecha.toLocaleDateString('es-ES', {
		day: 'numeric',
		month: 'short',
		...(fecha.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
	})
	return `${dia} · ${hora}`
}

// icono del tipo de aviso dentro de un círculo de su color
const IconoAviso = ({ tipo, apagado }: { tipo?: string; apagado: boolean }) => {
	const colores = useColores()
	const { icono, tono } = (tipo !== undefined ? ICONO_POR_TIPO[tipo] : undefined) ?? ICONO_GENERICO
	const { color, fondo } = coloresDeTono(colores, tono)
	return (
		<View
			style={[estilos.circulo, { backgroundColor: fondo }, apagado && estilos.circuloApagado]}
			importantForAccessibility="no-hide-descendants"
		>
			<Ionicons name={icono} size={24} color={color} />
		</View>
	)
}

// tarjetas fantasma mientras llega la primera página
const Esqueleto = () => {
	const colores = useColores()
	const pulso = useRef(new Animated.Value(0.55)).current
	useEffect(() => {
		const bucle = Animated.loop(
			Animated.sequence([
				Animated.timing(pulso, { toValue: 1, duration: 700, useNativeDriver: true }),
				Animated.timing(pulso, { toValue: 0.55, duration: 700, useNativeDriver: true }),
			]),
		)
		bucle.start()
		return () => bucle.stop()
	}, [pulso])
	const bloque = { backgroundColor: colores.superficieSuave }
	return (
		<View
			style={estilos.esqueleto}
			accessibilityRole="progressbar"
			accessibilityLabel="Cargando avisos"
		>
			<Animated.View style={[estilos.barra, estilos.barraGrupo, bloque, { opacity: pulso }]} />
			{[0, 1, 2, 3].map(i => (
				<Animated.View key={i} style={{ opacity: pulso }}>
					<Tarjeta variante="plana">
						<View style={estilos.fila}>
							<View style={[estilos.circulo, bloque]} />
							<View style={estilos.textos}>
								<View style={[estilos.barra, bloque, { width: '70%' }]} />
								<View style={[estilos.barra, bloque, { width: '92%' }]} />
								<View style={[estilos.barra, estilos.barraFina, bloque, { width: '30%' }]} />
							</View>
						</View>
					</Tarjeta>
				</Animated.View>
			))}
		</View>
	)
}

export default function Notificaciones() {
	const router = useRouter()
	const colores = useColores()
	const { noLeidas, refrescar } = useNoLeidas()
	// read marks applied here before the server list is reloaded
	const [leidasAqui, setLeidasAqui] = useState<ReadonlySet<string>>(new Set())
	const [todasLeidas, setTodasLeidas] = useState(false)
	const [marcandoTodas, setMarcandoTodas] = useState(false)

	const lista = useListaPaginada(p => getNotificacionesMovil(p), [])

	const estaLeida = (n: NotificacionMovil): boolean => n.leida || todasLeidas || leidasAqui.has(n.id)
	const noLeidasCargadas = lista.datos.filter(n => !estaLeida(n)).length
	const hayNoLeidas = noLeidas > 0 || noLeidasCargadas > 0
	const cuantasSinLeer = todasLeidas ? 0 : Math.max(noLeidas, noLeidasCargadas)

	const recargar = () => {
		setLeidasAqui(new Set())
		setTodasLeidas(false)
		lista.recargar()
		refrescar()
	}

	const abrir = (n: NotificacionMovil) => {
		if (!estaLeida(n)) {
			LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
			setLeidasAqui(previas => new Set(previas).add(n.id))
			leerNotificaciones({ ids: [n.id] })
				.then(refrescar)
				// marking as read is a hint: never block opening the notice
				.catch(() => undefined)
		}
		const ruta = rutaDeAviso({ clienteId: n.clienteId ?? null })
		if (ruta !== null) router.push(ruta)
	}

	const marcarTodas = () => {
		setMarcandoTodas(true)
		leerNotificaciones({ todas: true })
			.then(() => {
				LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
				setTodasLeidas(true)
				refrescar()
			})
			.catch((e: Error) => Alert.alert('No se han podido marcar', e.message))
			.finally(() => setMarcandoTodas(false))
	}

	if (lista.cargando && lista.datos.length === 0 && lista.error === null) {
		return (
			<Pantalla titulo="Notificaciones">
				<Esqueleto />
			</Pantalla>
		)
	}

	const cabecera =
		lista.datos.length > 0 ? (
			<View style={estilos.resumen}>
				<View style={estilos.resumenTexto}>
					{cuantasSinLeer > 0 ? (
						<>
							<View style={[estilos.punto, { backgroundColor: colores.primario }]} />
							<Texto variante="fuerte">
								{cuantasSinLeer === 1 ? '1 sin leer' : `${cuantasSinLeer} sin leer`}
							</Texto>
						</>
					) : (
						<>
							<Ionicons name="checkmark-circle" size={22} color={colores.exito} />
							<Texto variante="suave">Todo leído</Texto>
						</>
					)}
				</View>
				{hayNoLeidas && !todasLeidas ? (
					<Boton
						texto="Marcar todas"
						variante="fantasma"
						tamano="compacto"
						ancho={false}
						icono="checkmark-done"
						cargando={marcandoTodas}
						onPress={marcarTodas}
					/>
				) : null}
			</View>
		) : undefined

	return (
		<Pantalla titulo="Notificaciones" scroll={false}>
			<Lista
				{...lista}
				onRecargar={recargar}
				onCargarMas={lista.cargarMas}
				claveDe={n => n.id}
				cabecera={cabecera}
				renderItem={(n, indice) => {
					const leida = estaLeida(n)
					const conCliente = (n.clienteId ?? null) !== null
					const grupo = grupoDe(n.fecha)
					const anterior = indice > 0 ? lista.datos[indice - 1] : undefined
					const empiezaGrupo = anterior === undefined || grupoDe(anterior.fecha) !== grupo
					return (
						<View style={empiezaGrupo && indice > 0 ? estilos.nuevoGrupo : undefined}>
							{empiezaGrupo ? (
								<Texto
									variante="subtitulo"
									accessibilityRole="header"
									style={estilos.tituloGrupo}
								>
									{grupo}
								</Texto>
							) : null}
							<Tarjeta
								onPress={() => abrir(n)}
								variante={leida ? 'plana' : 'normal'}
								acento={leida ? undefined : colores.primario}
								// the accent stripe is 3 px wider than the border: keep icons aligned
								style={leida ? estilos.sinAcento : undefined}
								accessibilityLabel={`${leida ? '' : 'Sin leer. '}${n.titulo}${n.texto ? `. ${n.texto}` : ''}`}
							>
								<View style={estilos.fila}>
									<IconoAviso tipo={n.tipo} apagado={leida} />
									<View style={estilos.textos}>
										<View style={estilos.lineaTitulo}>
											<Texto
												variante="fuerte"
												numberOfLines={2}
												style={[estilos.titulo, leida && estilos.tituloLeido]}
											>
												{n.titulo}
											</Texto>
											<View style={estilos.hora}>
												<Texto
													variante="pequeno"
													style={leida ? undefined : { color: colores.primario, fontWeight: '600' }}
												>
													{formatoFecha(n.fecha, grupo)}
												</Texto>
												{leida ? null : (
													<View style={[estilos.punto, { backgroundColor: colores.primario }]} />
												)}
											</View>
										</View>
										{n.texto ? (
											<Texto variante="suave" numberOfLines={3}>
												{n.texto}
											</Texto>
										) : null}
										{conCliente ? (
											<View style={estilos.verFicha}>
												<Texto variante="pequeno" style={{ color: colores.primario, fontWeight: '600' }}>
													Ver ficha del cliente
												</Texto>
												<Ionicons name="chevron-forward" size={18} color={colores.primario} />
											</View>
										) : null}
									</View>
								</View>
							</Tarjeta>
						</View>
					)
				}}
				vacio={{
					titulo: 'No tienes avisos',
					texto: 'Aquí verás los avisos del panel de Teselia: clientes nuevos, tareas, ofertas…',
					icono: 'notifications-outline',
				}}
			/>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	resumen: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: ESPACIO.s,
		minHeight: 44,
		marginBottom: ESPACIO.xs,
	},
	resumenTexto: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s, flexShrink: 1 },
	nuevoGrupo: { paddingTop: ESPACIO.m },
	tituloGrupo: { marginBottom: ESPACIO.s + ESPACIO.xs },
	fila: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.m - ESPACIO.xs },
	circulo: {
		width: 48,
		height: 48,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
	circuloApagado: { opacity: 0.7 },
	sinAcento: { paddingLeft: ESPACIO.m + 3 },
	textos: { flex: 1, gap: ESPACIO.xs },
	lineaTitulo: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.s },
	titulo: { flex: 1 },
	tituloLeido: { fontWeight: '500' },
	hora: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs + 2, paddingTop: 3 },
	punto: { width: 10, height: 10, borderRadius: RADIO.total },
	verFicha: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingTop: ESPACIO.xs },
	esqueleto: { gap: ESPACIO.m - ESPACIO.xs },
	barra: { height: 16, borderRadius: RADIO.s },
	barraFina: { height: 12 },
	barraGrupo: { width: 80, height: 22, marginBottom: ESPACIO.xs },
})
