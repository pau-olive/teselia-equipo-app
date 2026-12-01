import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import {
	Alert,
	KeyboardAvoidingView,
	Linking,
	Platform,
	RefreshControl,
	ScrollView,
	StyleSheet,
	View,
} from 'react-native'

import { ApiError } from '@/api'
import { actualizarOcupa, borrarOcupa, getOcupa } from '@/api/ocupas'
import { BotonLlamar } from '@/llamadas/BotonLlamar'
import { BuscadorActivo } from '@/ocupas/buscador-activo'
import { faseDe, formatoDia, formatoFecha, lineaDireccion, nombreVisible } from '@/ocupas/estados'
import { MarcasChips } from '@/ocupas/marcas'
import { avisarCambioOcupas } from '@/ocupas/memoria'
import { SelectorFase } from '@/ocupas/selector-fase'
import {
	Aviso,
	Boton,
	Campo,
	ESPACIO,
	EstadoError,
	EstadoVacio,
	Pantalla,
	RADIO,
	Seccion,
	Tarjeta,
	Texto,
	useColores,
} from '@/ui'
import { Aparecer } from '@/ui/aparecer'
import { Bolita } from '@/ui/bolita'
import { Esqueleto } from '@/ui/esqueleto-clientes'
import { Iniciales } from '@/ui/iniciales'

import type { MarcaActivo, OcupaDetalle } from '@/api/ocupas'
import type { ActivoElegido } from '@/ocupas/buscador-activo'
import type { ComponentProps } from 'react'

const SOLAPE = ESPACIO.xl + ESPACIO.s

type Borrador = { nombre: string; telefono: string; email: string; numOcupantes: string; notas: string }

const borradorDe = (o: OcupaDetalle): Borrador => ({
	nombre: o.nombre ?? '',
	telefono: o.telefono ?? '',
	email: o.email ?? '',
	numOcupantes: o.numOcupantes === null ? '' : String(o.numOcupantes),
	notas: o.notas ?? '',
})

const mensajeDe = (e: unknown, porDefecto: string): string =>
	e instanceof ApiError && e.status !== 404 && e.status !== 405 ? e.message : porDefecto

// dato del ocupa en la franja azul (teléfono, email, ocupantes, activo, alta)
const DatoCabecera = ({ icono, texto, cursiva = false }: { icono: ComponentProps<typeof Ionicons>['name']; texto: string; cursiva?: boolean }) => {
	const colores = useColores()
	return (
		<View style={estilos.datoCabecera}>
			<Ionicons name={icono} size={18} color={colores.sobreCabeceraSuave} />
			<Texto numberOfLines={2} style={[estilos.flex, { color: colores.sobreCabeceraSuave }, cursiva && estilos.cursiva]}>
				{texto}
			</Texto>
		</View>
	)
}

// cabecera de la ficha (como la web): nombre, contacto, ocupantes, activo y fecha de alta
const Cabecera = ({ ocupa }: { ocupa: OcupaDetalle }) => {
	const colores = useColores()
	const nombre = nombreVisible({ nombre: ocupa.nombre, activo: null })
	const alta = formatoDia(ocupa.createdAt)
	return (
		<View style={[estilos.franja, { backgroundColor: colores.cabecera }]}>
			<View style={estilos.quien}>
				<Iniciales nombre={nombre.tieneNombre ? nombre.texto : null} tamano={72} variante="sobreAzul" />
				<Texto
					variante="titulo"
					numberOfLines={3}
					style={[estilos.flex, { color: colores.sobreCabecera }, !nombre.tieneNombre && estilos.cursiva]}
					accessibilityRole="header"
				>
					{nombre.texto}
				</Texto>
			</View>
			<View style={estilos.datosCabecera}>
				{ocupa.telefono === null ? null : <DatoCabecera icono="call-outline" texto={ocupa.telefono} />}
				{ocupa.email === null ? null : <DatoCabecera icono="mail-outline" texto={ocupa.email} />}
				{ocupa.numOcupantes === null ? null : (
					<DatoCabecera
						icono="people-outline"
						texto={ocupa.numOcupantes === 1 ? '1 ocupante' : `${ocupa.numOcupantes} ocupantes`}
					/>
				)}
				<DatoCabecera
					icono="business-outline"
					texto={ocupa.activo?.titulo || 'Sin activo'}
					cursiva={ocupa.activo === null}
				/>
				{alta === null ? null : <DatoCabecera icono="calendar-outline" texto={`Registrado el ${alta}`} />}
			</View>
		</View>
	)
}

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
					<Esqueleto ancho="40%" alto={16} />
					<Esqueleto alto={56} />
					<Esqueleto alto={56} />
				</Tarjeta>
				<Tarjeta variante="plana">
					<Esqueleto ancho="40%" alto={20} />
					<Esqueleto alto={56} />
					<Esqueleto alto={56} />
				</Tarjeta>
			</View>
		</View>
	)
}

// ficha del OCUPA (ocupa-ficha de la web): estado del ocupa, datos editables, historial de
// fases, su activo con las marcas, y borrar
export default function FichaOcupa() {
	const { id } = useLocalSearchParams<{ id: string }>()
	const colores = useColores()
	const [ocupa, setOcupa] = useState<OcupaDetalle | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [noEncontrado, setNoEncontrado] = useState(false)
	const [recargando, setRecargando] = useState(false)
	const [borrador, setBorrador] = useState<Borrador | null>(null)
	const [guardando, setGuardando] = useState(false)
	const [aviso, setAviso] = useState<{ tono: 'exito' | 'error'; texto: string } | null>(null)
	const [elegido, setElegido] = useState<ActivoElegido | null>(null)
	const [asignando, setAsignando] = useState(false)
	const [borrando, setBorrando] = useState(false)

	const cargar = useCallback(
		(esRecarga = false) => {
			if (esRecarga) setRecargando(true)
			setError(null)
			getOcupa(id)
				.then(o => {
					setOcupa(o)
					setNoEncontrado(false)
				})
				.catch((e: unknown) => {
					if (e instanceof ApiError && e.status === 404) setNoEncontrado(true)
					else setError(e instanceof ApiError ? e.message : 'No se ha podido cargar. Revisa la conexión.')
				})
				.finally(() => setRecargando(false))
		},
		[id],
	)

	useEffect(() => cargar(), [cargar])

	if (ocupa === null) {
		return (
			<Pantalla titulo="Ocupa" scroll={false}>
				{noEncontrado ? (
					<EstadoVacio titulo="No se encontró el ocupa" icono="person-outline" />
				) : error === null ? (
					<ScrollView scrollEnabled={false} accessibilityLabel="Cargando la ficha">
						<FichaEsqueleto />
					</ScrollView>
				) : (
					<EstadoError mensaje={error} onReintentar={() => cargar()} />
				)}
			</Pantalla>
		)
	}

	const actual = borrador ?? borradorDe(ocupa)
	const sucio = JSON.stringify(actual) !== JSON.stringify(borradorDe(ocupa))
	const poner = (campo: keyof Borrador, valor: string) => {
		setAviso(null)
		setBorrador({ ...actual, [campo]: valor })
	}

	const elegirFase = async (fase: string) => {
		const antes = ocupa
		setOcupa({ ...ocupa, fase, faseEtiqueta: null, faseColor: null, faseAt: new Date().toISOString() })
		try {
			const nuevo = await actualizarOcupa(ocupa.id, { fase })
			avisarCambioOcupas()
			if (nuevo !== null && nuevo.historial !== null) setOcupa(o => (o === null ? o : { ...o, ...nuevo }))
			else cargar()
		} catch {
			setOcupa(antes)
			Alert.alert('No se pudo guardar la fase')
		}
	}

	const guardar = async () => {
		if (!sucio || guardando) return
		const num = actual.numOcupantes.trim() === '' ? null : Number(actual.numOcupantes)
		setGuardando(true)
		setAviso(null)
		try {
			await actualizarOcupa(ocupa.id, {
				nombre: actual.nombre,
				telefono: actual.telefono,
				email: actual.email,
				numOcupantes: num !== null && Number.isInteger(num) ? num : null,
				notas: actual.notas,
			})
			setOcupa({
				...ocupa,
				nombre: actual.nombre.trim() === '' ? null : actual.nombre,
				telefono: actual.telefono.trim() === '' ? null : actual.telefono,
				email: actual.email.trim() === '' ? null : actual.email,
				numOcupantes: num !== null && Number.isInteger(num) ? num : null,
				notas: actual.notas.trim() === '' ? null : actual.notas,
			})
			setBorrador(null)
			avisarCambioOcupas()
			setAviso({ tono: 'exito', texto: 'Cambios guardados' })
		} catch (e) {
			setAviso({ tono: 'error', texto: mensajeDe(e, 'No se pudieron guardar los cambios') })
		} finally {
			setGuardando(false)
		}
	}

	const asignar = async () => {
		if (elegido === null || asignando) return
		setAsignando(true)
		try {
			await actualizarOcupa(ocupa.id, { activoId: elegido.id })
			setElegido(null)
			avisarCambioOcupas()
			Alert.alert('Activo asignado')
			cargar()
		} catch (e) {
			Alert.alert('No se pudo asignar el activo', mensajeDe(e, ''))
		} finally {
			setAsignando(false)
		}
	}

	const borrar = () => {
		Alert.alert('¿Borrar este ocupa?', 'Desaparecerá de Gestión. Las marcas del activo no se tocan.', [
			{ text: 'Cancelar', style: 'cancel' },
			{
				text: 'Borrar ocupa',
				style: 'destructive',
				onPress: () => {
					setBorrando(true)
					borrarOcupa(ocupa.id)
						.then(() => {
							avisarCambioOcupas()
							router.back()
						})
						.catch((e: unknown) => Alert.alert('No se pudo borrar el ocupa', mensajeDe(e, '')))
						.finally(() => setBorrando(false))
				},
			},
		])
	}

	const cambiarMarcas = (_activoId: string, marcas: MarcaActivo[]) =>
		setOcupa(o => (o === null ? o : { ...o, marcasActivo: marcas }))

	const direccionActivo = ocupa.activo === null ? null : lineaDireccion(ocupa.activo)

	return (
		<Pantalla titulo="Ocupa" scroll={false}>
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
					<View style={[estilos.sobreestiro, { backgroundColor: colores.cabecera }]} />
					<Cabecera ocupa={ocupa} />

					<View style={estilos.cuerpo}>
						<Aparecer>
							<Tarjeta relleno="amplio" style={estilos.acciones}>
								<View style={estilos.huecos}>
									<Texto variante="pequeno">Estado del ocupa</Texto>
									<SelectorFase
										fase={ocupa.fase}
										faseEtiqueta={ocupa.faseEtiqueta}
										faseColor={ocupa.faseColor}
										faseAt={ocupa.faseAt}
										onElegir={elegirFase}
									/>
								</View>
								{ocupa.telefono === null ? null : (
									<BotonLlamar telefono={ocupa.telefono} nombre={nombreVisible(ocupa).texto} />
								)}
								{ocupa.email === null ? null : (
									<Boton
										texto={ocupa.email}
										icono="mail-outline"
										variante="secundario"
										onPress={() =>
											void Linking.openURL(`mailto:${ocupa.email ?? ''}`).catch(() =>
												Alert.alert('No hay ninguna app de correo configurada.'),
											)
										}
									/>
								)}
							</Tarjeta>
						</Aparecer>

						{error === null ? null : <Aviso tono="error">{error}</Aviso>}

						<Aparecer retraso={60}>
							<Seccion titulo="Datos del ocupa">
								<Tarjeta style={estilos.formulario}>
									<Campo
										etiqueta="Nombre"
										value={actual.nombre}
										maxLength={200}
										onChangeText={v => poner('nombre', v)}
									/>
									<Campo
										etiqueta="Teléfono"
										value={actual.telefono}
										maxLength={50}
										keyboardType="phone-pad"
										onChangeText={v => poner('telefono', v)}
									/>
									<Campo
										etiqueta="Email"
										value={actual.email}
										maxLength={200}
										keyboardType="email-address"
										autoCapitalize="none"
										autoCorrect={false}
										onChangeText={v => poner('email', v)}
									/>
									<Campo
										etiqueta="Nº de ocupantes"
										value={actual.numOcupantes}
										maxLength={3}
										keyboardType="number-pad"
										onChangeText={v => poner('numOcupantes', v.replace(/[^0-9]/g, ''))}
									/>
									<Campo
										etiqueta="Notas"
										value={actual.notas}
										maxLength={5000}
										multiline
										onChangeText={v => poner('notas', v)}
									/>
									{aviso === null ? null : <Aviso tono={aviso.tono}>{aviso.texto}</Aviso>}
									<Boton
										texto="Guardar cambios"
										icono="checkmark"
										onPress={() => void guardar()}
										cargando={guardando}
										desactivado={!sucio}
									/>
								</Tarjeta>
							</Seccion>
						</Aparecer>

						{ocupa.historial === null ? null : (
							<Aparecer retraso={120}>
								<Seccion titulo="Historial de fases">
									<Tarjeta>
										{ocupa.historial.length === 0 ? (
											<Texto variante="suave">Sin cambios registrados</Texto>
										) : (
											ocupa.historial.map((h, i) => {
												const f = faseDe(h.fase, h.etiqueta)
												return (
													<View key={`${h.fase}-${h.fecha ?? i}`} style={estilos.cambio}>
														<Ionicons name="time-outline" size={18} color={colores.textoSuave} />
														<Bolita color={f?.color ?? null} tamano={12} />
														<Texto variante="fuerte" style={estilos.flex}>
															{f?.etiqueta ?? h.fase}
														</Texto>
														<Texto variante="pequeno" style={estilos.numeros}>
															{formatoFecha(h.fecha) ?? ''}
														</Texto>
													</View>
												)
											})
										)}
									</Tarjeta>
								</Seccion>
							</Aparecer>
						)}

						<Aparecer retraso={160}>
							<Seccion titulo="Activo">
								{ocupa.activo === null ? (
									<Tarjeta>
										<Texto variante="suave">
											Este ocupa no tiene activo. Asígnale uno para ver su ficha y sus marcas.
										</Texto>
										{elegido === null ? (
											<BuscadorActivo
												etiqueta="Activo"
												placeholder="Busca un activo…"
												onElegir={setElegido}
												desactivado={asignando}
											/>
										) : (
											<View style={[estilos.elegido, { backgroundColor: colores.superficieSuave }]}>
												<Ionicons name="business-outline" size={22} color={colores.primario} />
												<View style={estilos.flex}>
													<Texto variante="fuerte">{elegido.titulo}</Texto>
													{elegido.detalle === null ? null : (
														<Texto variante="pequeno">{elegido.detalle}</Texto>
													)}
												</View>
												<Ionicons
													name="close-circle"
													size={26}
													color={colores.textoSuave}
													onPress={() => setElegido(null)}
													accessibilityLabel="Quitar"
												/>
											</View>
										)}
										<Boton
											texto="Asignar activo"
											icono="link"
											onPress={() => void asignar()}
											cargando={asignando}
											desactivado={elegido === null}
										/>
									</Tarjeta>
								) : (
									<Tarjeta>
										<View style={estilos.activo}>
											<View style={[estilos.iconoActivo, { backgroundColor: colores.primarioSuave }]}>
												<Ionicons name="business" size={24} color={colores.primario} />
											</View>
											<View style={estilos.flex}>
												<Texto variante="subtitulo">
													{ocupa.activo.titulo === '' ? 'Activo sin título' : ocupa.activo.titulo}
												</Texto>
												{direccionActivo === null ? null : (
													<Texto variante="suave">{direccionActivo}</Texto>
												)}
											</View>
										</View>
										<Boton
											texto="Ver ficha del activo"
											icono="business-outline"
											variante="secundario"
											onPress={() =>
												router.push({ pathname: '/activos/[id]', params: { id: ocupa.activo?.id ?? '' } })
											}
										/>
										<View style={[estilos.separador, { backgroundColor: colores.borde }]} />
										<Texto variante="pequeno">Estado del activo</Texto>
										<MarcasChips
											activoId={ocupa.activo.id}
											marcas={ocupa.marcasActivo}
											onCambio={cambiarMarcas}
										/>
									</Tarjeta>
								)}
							</Seccion>
						</Aparecer>

						<Boton
							texto="Borrar ocupa"
							icono="trash-outline"
							variante="peligro"
							onPress={borrar}
							cargando={borrando}
						/>
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</Pantalla>
	)
}

const MARGEN = ESPACIO.m + ESPACIO.xs

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	cursiva: { fontStyle: 'italic' },
	contenido: { paddingBottom: ESPACIO.xl * 2 },
	sobreestiro: { position: 'absolute', top: -600, left: 0, right: 0, height: 600 },
	franja: {
		paddingHorizontal: MARGEN,
		paddingTop: ESPACIO.s,
		paddingBottom: SOLAPE + ESPACIO.l,
		gap: ESPACIO.m,
	},
	quien: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	datosCabecera: { gap: ESPACIO.xs + 2 },
	datoCabecera: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	esqueletoSobreAzul: { opacity: 0.35 },
	huecos: { gap: ESPACIO.s },
	cuerpo: { paddingHorizontal: MARGEN, marginTop: -SOLAPE, gap: ESPACIO.l },
	acciones: { gap: ESPACIO.m },
	formulario: { gap: ESPACIO.m },
	cambio: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s, minHeight: 36 },
	numeros: { fontVariant: ['tabular-nums'] },
	activo: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACIO.m },
	iconoActivo: { width: 48, height: 48, borderRadius: RADIO.m, alignItems: 'center', justifyContent: 'center' },
	elegido: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 4,
		padding: ESPACIO.s + 4,
		borderRadius: RADIO.s + 2,
	},
	separador: { height: StyleSheet.hairlineWidth, marginVertical: ESPACIO.xs },
})
