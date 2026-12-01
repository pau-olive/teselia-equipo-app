import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { ApiError } from '@/api'
import { registrarOcupa } from '@/api/ocupas'
import { BuscadorActivo } from '@/ocupas/buscador-activo'
import { FASE_INICIAL } from '@/ocupas/estados'
import { avisarCambioOcupas } from '@/ocupas/memoria'
import { SelectorFase } from '@/ocupas/selector-fase'
import { Aviso, Boton, Campo, ESPACIO, Pantalla, RADIO, Seccion, Tarjeta, Texto, useColores } from '@/ui'

import type { ActivoElegido } from '@/ocupas/buscador-activo'
import type { Href } from 'expo-router'

// registrar ocupa (registrar-ocupa-dialog de la web): activo (opcional, o fijo si viene de una
// parada de la Ruta), nombre, teléfono, email, nº de ocupantes, notas y fase inicial
export default function RegistrarOcupa() {
	const colores = useColores()
	const params = useLocalSearchParams<{ activoId?: string; activoTitulo?: string }>()
	const activoFijo: ActivoElegido | null =
		typeof params.activoId === 'string' && params.activoId !== ''
			? { id: params.activoId, titulo: params.activoTitulo ?? '', detalle: null }
			: null
	const [activo, setActivo] = useState<ActivoElegido | null>(null)
	const [nombre, setNombre] = useState('')
	const [telefono, setTelefono] = useState('')
	const [email, setEmail] = useState('')
	const [numOcupantes, setNumOcupantes] = useState('')
	const [notas, setNotas] = useState('')
	const [fase, setFase] = useState(FASE_INICIAL)
	const [guardando, setGuardando] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const elegido = activoFijo ?? activo

	const guardar = async () => {
		if (guardando) return
		const num = numOcupantes.trim() === '' ? null : Number(numOcupantes)
		setGuardando(true)
		setError(null)
		try {
			const { id } = await registrarOcupa({
				activoId: elegido?.id ?? null,
				nombre,
				telefono,
				email,
				numOcupantes: num !== null && Number.isInteger(num) ? num : null,
				notas,
				fase,
			})
			avisarCambioOcupas()
			// como la web: tras registrar se abre la ficha del ocupa
			if (id === null) router.back()
			else router.replace(`/mas/ocupas/${encodeURIComponent(id)}` as Href)
		} catch (e) {
			setError(e instanceof ApiError && e.status !== 404 ? e.message : 'No se pudo registrar el ocupa')
		} finally {
			setGuardando(false)
		}
	}

	return (
		<Pantalla titulo="Registrar ocupa" scroll={false}>
			<KeyboardAvoidingView
				style={estilos.flex}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
				keyboardVerticalOffset={100}
			>
				<ScrollView
					style={[estilos.flex, { backgroundColor: colores.fondo }]}
					contentContainerStyle={estilos.contenido}
					keyboardShouldPersistTaps="handled"
					contentInsetAdjustmentBehavior="automatic"
				>
					<Texto variante="suave">La fase de gestión es del ocupa; las marcas siguen siendo del activo.</Texto>

					<Seccion titulo="Activo">
						<Tarjeta>
							{elegido === null ? (
								<BuscadorActivo
									etiqueta="Activo"
									placeholder="Busca un activo (opcional)…"
									onElegir={setActivo}
									desactivado={guardando}
								/>
							) : (
								<View style={[estilos.elegido, { backgroundColor: colores.superficieSuave }]}>
									<View style={[estilos.icono, { backgroundColor: colores.primarioSuave }]}>
										<Ionicons name="business" size={22} color={colores.primario} />
									</View>
									<View style={estilos.flex}>
										<Texto variante="fuerte">{elegido.titulo === '' ? 'Este activo' : elegido.titulo}</Texto>
										{elegido.detalle === null ? null : <Texto variante="pequeno">{elegido.detalle}</Texto>}
									</View>
								</View>
							)}
							{activoFijo === null && activo !== null ? (
								<Pressable
									onPress={() => setActivo(null)}
									disabled={guardando}
									accessibilityRole="button"
									hitSlop={8}
									style={({ pressed }) => [estilos.quitar, pressed && { opacity: 0.6 }]}
								>
									<Texto variante="enlace">Registrar sin activo</Texto>
								</Pressable>
							) : null}
						</Tarjeta>
					</Seccion>

					<Seccion titulo="Datos del ocupa">
						<Tarjeta style={estilos.formulario}>
							<Campo etiqueta="Nombre" value={nombre} maxLength={200} onChangeText={setNombre} icono="person-outline" />
							<Campo
								etiqueta="Teléfono"
								value={telefono}
								maxLength={50}
								keyboardType="phone-pad"
								onChangeText={setTelefono}
								icono="call-outline"
							/>
							<Campo
								etiqueta="Email"
								value={email}
								maxLength={200}
								keyboardType="email-address"
								autoCapitalize="none"
								autoCorrect={false}
								onChangeText={setEmail}
								icono="mail-outline"
							/>
							<Campo
								etiqueta="Nº de ocupantes"
								value={numOcupantes}
								maxLength={3}
								keyboardType="number-pad"
								onChangeText={v => setNumOcupantes(v.replace(/[^0-9]/g, ''))}
								icono="people-outline"
							/>
							<Campo etiqueta="Notas" value={notas} maxLength={5000} multiline onChangeText={setNotas} />
						</Tarjeta>
					</Seccion>

					<Seccion titulo="Fase inicial">
						<SelectorFase fase={fase} onElegir={setFase} titulo="Fase inicial" />
					</Seccion>

					{error === null ? null : <Aviso tono="error">{error}</Aviso>}

					<View style={estilos.botones}>
						<Boton
							texto={guardando ? 'Guardando…' : 'Registrar'}
							icono="person-add"
							onPress={() => void guardar()}
							cargando={guardando}
						/>
						<Boton texto="Cancelar" variante="secundario" onPress={() => router.back()} desactivado={guardando} />
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	flex: { flex: 1 },
	contenido: {
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m + ESPACIO.xs,
		paddingBottom: ESPACIO.xxl,
		gap: ESPACIO.l,
	},
	formulario: { gap: ESPACIO.m },
	elegido: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: ESPACIO.s + 4,
		padding: ESPACIO.s + 4,
		borderRadius: RADIO.s + 2,
	},
	icono: { width: 44, height: 44, borderRadius: RADIO.m, alignItems: 'center', justifyContent: 'center' },
	quitar: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
	botones: { gap: ESPACIO.s + 4 },
})
