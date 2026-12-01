import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api'
import { actualizarOcupa, getOcupas } from '@/api/ocupas'
import { useListaPaginada } from '@/hooks/use-lista-paginada'
import { FASES_GESTION, lineaDireccion, nombreVisible } from '@/ocupas/estados'
import { avisarCambioOcupas, versionOcupas } from '@/ocupas/memoria'
import { SelectorFase } from '@/ocupas/selector-fase'
import { Boton, Campo, ESPACIO, EstadoVacio, Lista, RADIO, Tarjeta, Texto, useColores, useSombra } from '@/ui'
import { Aparecer } from '@/ui/aparecer'
import { Esqueleto } from '@/ui/esqueleto-clientes'
import { Iniciales } from '@/ui/iniciales'

import type { FaseResumen, OcupaResumen } from '@/api/ocupas'
import type { Href } from 'expo-router'
import type { ReactNode } from 'react'

const ESPERA_BUSQUEDA_MS = 300
// tras cambiar fases se revalida UNA vez cuando dejan de llegar cambios (como la web)
const REVALIDAR_MS = 1500

type Elemento = { tipo: 'ocupa'; ocupa: OcupaResumen } | { tipo: 'esqueleto'; id: string }
const ESQUELETOS: Elemento[] = ['e1', 'e2', 'e3', 'e4'].map(id => ({ tipo: 'esqueleto', id }))

type Cambio = { fase: string; faseAt: string }

// embudo de las 5 fases (OcupaPhaseFunnel de la web): hace de filtro; tocar otra vez lo quita
const Embudo = ({
	conteos,
	cargando,
	elegida,
	onElegir,
}: {
	conteos: Record<string, number> | null
	cargando: boolean
	elegida: string | null
	onElegir: (fase: string) => void
}) => {
	const colores = useColores()
	return (
		<ScrollView
			horizontal
			showsHorizontalScrollIndicator={false}
			contentContainerStyle={estilos.embudo}
			style={estilos.embudoCaja}
		>
			{FASES_GESTION.map((f, i) => {
				const activa = elegida === null || elegida === f.valor
				const marcada = elegida === f.valor
				return (
					<Pressable
						key={f.valor}
						onPress={() => onElegir(f.valor)}
						accessibilityRole="button"
						accessibilityState={{ selected: marcada }}
						accessibilityLabel={`Fase ${i + 1}, ${f.etiqueta}${conteos === null ? '' : `, ${conteos[f.valor] ?? 0}`}${marcada ? ', pulsa otra vez para quitar el filtro' : ''}`}
						style={({ pressed }) => [
							estilos.paso,
							{ backgroundColor: f.color, opacity: activa ? (pressed ? 0.85 : 1) : 0.4 },
							marcada && [estilos.pasoMarcado, { borderColor: colores.texto }],
						]}
					>
						<View style={estilos.flex}>
							<Texto style={[estilos.pasoNumero, { color: colores.sobrePrimario }]}>{`Fase ${i + 1}`}</Texto>
							<Texto numberOfLines={1} style={[estilos.pasoNombre, { color: colores.sobrePrimario }]}>
								{f.etiqueta}
							</Texto>
						</View>
						<View style={[estilos.cuenta, { backgroundColor: colores.tarjeta }]}>
							{conteos !== null ? (
								<Texto variante="dato" style={estilos.cuentaTexto}>
									{conteos[f.valor] ?? 0}
								</Texto>
							) : cargando ? (
								<ActivityIndicator size="small" color={colores.textoSuave} />
							) : (
								<Texto style={[estilos.cuentaTexto, { color: colores.textoSuave }]}>–</Texto>
							)}
						</View>
					</Pressable>
				)
			})}
		</ScrollView>
	)
}

const FichaEnLista = ({
	ocupa,
	indice,
	onFase,
}: {
	ocupa: OcupaResumen
	indice: number
	onFase: (ocupa: OcupaResumen, fase: string) => Promise<void>
}) => {
	const colores = useColores()
	const nombre = nombreVisible(ocupa)
	const contacto = [ocupa.telefono, ocupa.email].filter(Boolean).join(' · ')
	const direccion = ocupa.activo === null ? null : lineaDireccion(ocupa.activo)
	return (
		<Aparecer retraso={Math.min(indice, 6) * 40}>
			<Tarjeta
				onPress={() => router.push(`/mas/ocupas/${encodeURIComponent(ocupa.id)}` as Href)}
				accessibilityLabel={`Abrir ficha de ${nombre.texto}`}
			>
				<View style={estilos.fila}>
					<Iniciales nombre={nombre.tieneNombre ? nombre.texto : null} tamano={52} />
					<View style={estilos.textos}>
						<Texto
							variante="subtitulo"
							numberOfLines={2}
							style={!nombre.tieneNombre && [estilos.sinNombre, { color: colores.textoSuave }]}
						>
							{nombre.texto}
						</Texto>
						{contacto === '' ? null : (
							<View style={estilos.dato}>
								{ocupa.telefono === null ? null : (
									<Ionicons name="call-outline" size={16} color={colores.textoSuave} />
								)}
								<Texto variante="fuerte" numberOfLines={1} style={[estilos.flex, estilos.numeros]}>
									{contacto}
								</Texto>
							</View>
						)}
					</View>
					<Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
				</View>

				<View style={[estilos.activo, { backgroundColor: colores.superficieSuave }]}>
					<Ionicons name="business-outline" size={20} color={colores.textoSuave} style={estilos.icono} />
					{ocupa.activo === null ? (
						<Texto variante="suave" style={estilos.sinNombre}>
							Sin activo
						</Texto>
					) : (
						<View style={estilos.flex}>
							<Texto variante="fuerte" numberOfLines={2}>
								{ocupa.activo.titulo === '' ? 'Activo sin título' : ocupa.activo.titulo}
							</Texto>
							<Texto variante="pequeno" numberOfLines={2}>
								{direccion ?? '—'}
							</Texto>
						</View>
					)}
				</View>

				<View style={estilos.estado}>
					<Texto variante="pequeno">Estado del ocupa</Texto>
					<SelectorFase
						fase={ocupa.fase}
						faseEtiqueta={ocupa.faseEtiqueta}
						faseColor={ocupa.faseColor}
						faseAt={ocupa.faseAt}
						onElegir={f => onFase(ocupa, f)}
						compacto
					/>
				</View>
			</Tarjeta>
		</Aparecer>
	)
}

const FichaEsqueleto = () => (
	<Tarjeta variante="plana">
		<View style={estilos.fila}>
			<Esqueleto ancho={52} alto={52} radio={RADIO.total} />
			<View style={estilos.textos}>
				<Esqueleto ancho="70%" alto={22} />
				<Esqueleto ancho="45%" alto={16} />
			</View>
		</View>
		<Esqueleto alto={56} radio={RADIO.s} />
		<Esqueleto alto={48} radio={RADIO.s} />
	</Tarjeta>
)

// Ocupas › Gestión: como Clientes, pero cada fila es un OCUPA registrado (ocupas-gestion-page
// de la web): embudo de fases (filtro), buscador, lista y «Registrar ocupa»
export const GestionOcupas = ({
	cabecera,
	onRegistrados,
}: {
	cabecera: ReactNode
	onRegistrados: (n: number | null) => void
}) => {
	const colores = useColores()
	const sombra = useSombra('media')
	const [texto, setTexto] = useState('')
	const [busqueda, setBusqueda] = useState('')
	const [fase, setFase] = useState<string | null>(null)
	const [fases, setFases] = useState<FaseResumen[] | null>(null)
	const [noDisponible, setNoDisponible] = useState(false)
	// fases cambiadas en esta pantalla mientras llega la revalidación
	const [cambios, setCambios] = useState<Record<string, Cambio>>({})
	const revalidar = useRef<ReturnType<typeof setTimeout> | null>(null)

	useEffect(() => {
		const espera = setTimeout(() => setBusqueda(texto.trim()), ESPERA_BUSQUEDA_MS)
		return () => clearTimeout(espera)
	}, [texto])

	const lista = useListaPaginada(
		async p => {
			try {
				const res = await getOcupas({ ...p, q: busqueda, fase })
				if (p.offset === 0) {
					setFases(res.fases)
					setCambios({})
				}
				setNoDisponible(false)
				return res
			} catch (e) {
				// la API de la app aún no existe en el servidor: se oculta con un aviso tranquilo
				if (e instanceof ApiError && e.status === 404) {
					setNoDisponible(true)
					return { items: [], total: 0 }
				}
				throw e
			}
		},
		[busqueda, fase],
	)

	// al volver de la ficha o del alta, la lista se pone al día
	const versionVista = useRef(versionOcupas())
	useFocusEffect(
		useCallback(() => {
			if (versionVista.current === versionOcupas()) return
			versionVista.current = versionOcupas()
			lista.recargar()
			// eslint-disable-next-line react-hooks/exhaustive-deps
		}, []),
	)
	useEffect(
		() => () => {
			if (revalidar.current !== null) clearTimeout(revalidar.current)
		},
		[],
	)

	// conteos del embudo: los del servidor + los cambios hechos aquí
	let conteos: Record<string, number> | null = null
	if (fases !== null && fases.length > 0) {
		conteos = Object.fromEntries(fases.map(f => [f.valor, f.total]))
		for (const o of lista.datos) {
			const c = cambios[o.id]
			if (c === undefined || o.fase === null || c.fase === o.fase) continue
			conteos[o.fase] = Math.max(0, (conteos[o.fase] ?? 0) - 1)
			conteos[c.fase] = (conteos[c.fase] ?? 0) + 1
		}
	}
	const registrados =
		conteos !== null && busqueda === '' ? Object.values(conteos).reduce((n, c) => n + c, 0) : null

	useEffect(() => {
		if (registrados !== null) onRegistrados(registrados)
	}, [registrados, onRegistrados])

	const elegirFase = async (ocupa: OcupaResumen, nueva: string) => {
		const antes = cambios[ocupa.id]
		setCambios(c => ({ ...c, [ocupa.id]: { fase: nueva, faseAt: new Date().toISOString() } }))
		try {
			await actualizarOcupa(ocupa.id, { fase: nueva })
			avisarCambioOcupas()
			versionVista.current = versionOcupas()
			if (revalidar.current !== null) clearTimeout(revalidar.current)
			revalidar.current = setTimeout(() => lista.recargar(), REVALIDAR_MS)
		} catch {
			setCambios(c => {
				const resto = { ...c }
				if (antes === undefined) delete resto[ocupa.id]
				else resto[ocupa.id] = antes
				return resto
			})
			Alert.alert('No se pudo guardar la fase')
		}
	}

	// con filtro de fase, el ocupa que sale de esa fase desaparece de la lista
	const visibles = lista.datos
		.map(o => {
			const c = cambios[o.id]
			return c === undefined ? o : { ...o, fase: c.fase, faseEtiqueta: null, faseColor: null, faseAt: c.faseAt }
		})
		.filter(o => fase === null || o.fase === fase)

	const conEsqueleto = lista.cargando && lista.datos.length === 0
	const elementos: Elemento[] = conEsqueleto ? ESQUELETOS : visibles.map(ocupa => ({ tipo: 'ocupa', ocupa }))
	const total = lista.total

	const vacio =
		registrados === 0
			? {
					titulo: 'Aún no hay ocupas registrados',
					texto: 'Registra la persona u ocupación de un activo para seguir su gestión por fases.',
					icono: 'lock-closed-outline' as const,
				}
			: {
					titulo: 'Ningún ocupa coincide con la búsqueda o el filtro',
					icono: 'search-outline' as const,
				}

	if (noDisponible) {
		return (
			<View style={estilos.noDisponible}>
				{cabecera}
				<EstadoVacio
					titulo="Gestión de ocupas aún no está disponible en la app"
					texto="Mientras tanto la tienes en la web, en Ocupas › Gestión."
					icono="lock-closed-outline"
				/>
			</View>
		)
	}

	return (
		<View style={estilos.flex}>
			<Lista<Elemento>
				datos={elementos}
				cargando={false}
				error={conEsqueleto || lista.error === null ? null : 'No se pudieron cargar los ocupas'}
				recargando={lista.recargando}
				hayMas={!conEsqueleto && lista.hayMas}
				cargandoMas={lista.cargandoMas}
				onRecargar={lista.recargar}
				onCargarMas={lista.cargarMas}
				claveDe={e => (e.tipo === 'ocupa' ? e.ocupa.id : e.id)}
				renderItem={(e, indice) =>
					e.tipo === 'ocupa' ? (
						<FichaEnLista ocupa={e.ocupa} indice={indice} onFase={elegirFase} />
					) : (
						<FichaEsqueleto />
					)
				}
				vacio={vacio}
				cabecera={
					<View style={estilos.cabecera}>
						{cabecera}
						<Embudo
							conteos={conteos}
							cargando={lista.cargando}
							elegida={fase}
							onElegir={f => setFase(actual => (actual === f ? null : f))}
						/>
						<Campo
							etiqueta="Buscar"
							icono="search"
							placeholder="Buscar por nombre, teléfono, dirección o municipio"
							value={texto}
							onChangeText={setTexto}
							autoCorrect={false}
							returnKeyType="search"
							clearButtonMode="while-editing"
						/>
						{conEsqueleto || lista.error !== null ? null : (
							<View style={estilos.total} accessibilityLiveRegion="polite">
								<Texto variante="pequeno">
									{`${total === 1 ? '1 ocupa' : `${total} ocupas`}${
										lista.datos.length < total ? ` · ${lista.datos.length} de ${total}` : ''
									}`}
								</Texto>
								{lista.cargando || texto.trim() !== busqueda ? (
									<ActivityIndicator size="small" color={colores.primario} />
								) : null}
							</View>
						)}
					</View>
				}
			/>
			<View style={estilos.flotante} pointerEvents="box-none">
				<Boton
					texto="Registrar ocupa"
					icono="person-add"
					ancho={false}
					onPress={() => router.push('/mas/ocupas/nuevo' as Href)}
					style={[estilos.botonFlotante, sombra]}
				/>
			</View>
		</View>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	cabecera: { gap: ESPACIO.m, paddingBottom: ESPACIO.xs },
	noDisponible: {
		flex: 1,
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m,
		gap: ESPACIO.m,
	},
	embudoCaja: { marginHorizontal: -(ESPACIO.m + ESPACIO.xs) },
	embudo: { gap: ESPACIO.s, paddingHorizontal: ESPACIO.m + ESPACIO.xs, paddingVertical: 2 },
	paso: {
		width: 168,
		minHeight: 68,
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s,
		paddingHorizontal: ESPACIO.m - 2,
		paddingVertical: ESPACIO.s,
		borderRadius: RADIO.m,
		borderWidth: 2,
		borderColor: 'transparent',
	},
	pasoMarcado: { borderWidth: 2 },
	pasoNumero: { fontSize: 13, lineHeight: 17, fontWeight: '600', opacity: 0.85 },
	pasoNombre: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
	cuenta: {
		minWidth: 34,
		height: 30,
		paddingHorizontal: ESPACIO.s,
		borderRadius: RADIO.s,
		alignItems: 'center',
		justifyContent: 'center',
	},
	cuentaTexto: { fontSize: 15, lineHeight: 20, fontWeight: '700' },
	total: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.s },
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	textos: { flex: 1, gap: ESPACIO.xs },
	sinNombre: { fontStyle: 'italic' },
	dato: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.xs + 2 },
	numeros: { fontVariant: ['tabular-nums'] },
	activo: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: ESPACIO.s + 2,
		padding: ESPACIO.s + 4,
		borderRadius: RADIO.s + 2,
	},
	icono: { marginTop: 2 },
	estado: { gap: ESPACIO.xs },
	flotante: { position: 'absolute', right: ESPACIO.m + ESPACIO.xs, bottom: ESPACIO.m + ESPACIO.xs },
	botonFlotante: { paddingHorizontal: ESPACIO.l },
})
