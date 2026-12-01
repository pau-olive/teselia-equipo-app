import { useCallback, useEffect, useState } from 'react'
import { Alert, AppState, PermissionsAndroid, Platform, Switch, View } from 'react-native'

import { Boton, Tarjeta, Texto, useColores } from '@/ui'

import { useEstadoEscucha } from '@/llamadas/estado-escucha'

import { TeseliaGrabaciones } from '../../modules/grabaciones'

// grabación automática propia de Teselia Equipo (Android sin grabador en el marcador: Xiaomi,
// Pixel, móviles con «Teléfono de Google»…): un servicio de accesibilidad graba las llamadas que
// salen de la app y deja el audio en Recordings/Call, de donde la cola lo sube solo
export const grabacionAutomaticaActiva = (): boolean =>
	Platform.OS === 'android' && (TeseliaGrabaciones?.grabacionAutomaticaActiva() ?? false)

// activada en ajustes Y corriendo: Xiaomi y otros matan el servicio con el ahorro de batería y
// la accesibilidad sigue marcada, pero no graba nada
export const servicioGrabacionVivo = (): boolean =>
	grabacionAutomaticaActiva() && (TeseliaGrabaciones?.servicioGrabacionVivo?.() ?? true)

// la llamada va a quedar grabada sin tocar nada: grabación propia activada o marcador de Samsung
export const seGrabaSola = (): boolean =>
	Platform.OS === 'android' &&
	(servicioGrabacionVivo() || (TeseliaGrabaciones?.fabricante ?? '').toLowerCase() === 'samsung')

// antes de llamar (android): si no se va a grabar, avisa y ofrece activarlo. true = seguir llamando
export const confirmarLlamadaSinGrabar = (irAActivar: () => void): Promise<boolean> =>
	new Promise(resolve => {
		if (
			Platform.OS !== 'android' ||
			seGrabaSola() ||
			TeseliaGrabaciones?.grabacionAutomaticaActiva === undefined
		) {
			resolve(true)
			return
		}
		Alert.alert(
			'La llamada no se va a grabar',
			'Activa la grabación automática una vez y las llamadas que hagas desde la app se grabarán y se subirán solas a la ficha.',
			[
				{ text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
				{ text: 'Llamar sin grabar', onPress: () => resolve(true) },
				{
					text: 'Activar',
					onPress: () => {
						irAActivar()
						resolve(false)
					},
				},
			],
			{ cancelable: true, onDismiss: () => resolve(false) },
		)
	})

// la app lo llama justo antes de marcar: solo se graba esa llamada, nunca las personales
export const armarGrabacionAutomatica = (): void => {
	if (Platform.OS !== 'android') return
	try {
		TeseliaGrabaciones?.armarGrabacion()
	} catch {
		// versión antigua del módulo nativo: sin grabación automática
	}
}

const pedirPermisos = async (): Promise<boolean> => {
	const r = await PermissionsAndroid.requestMultiple([
		PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
		PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
		PermissionsAndroid.PERMISSIONS.CALL_PHONE,
	])
	// registro de llamadas: el número de las llamadas de clientes que no salen de la app (entrantes y
	// marcadas a mano). si lo niega, solo se graban las de la app
	await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG).catch(() => undefined)
	// avisos con la app cerrada (Android 13+); si lo niega, la grabación funciona igual
	if (Number(Platform.Version) >= 33)
		await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => undefined)
	return Object.values(r).every(v => v === PermissionsAndroid.RESULTS.GRANTED)
}

const permisoRegistro = (): Promise<boolean> =>
	PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG).catch(() => false)

export const TarjetaGrabacionAutomatica = () => {
	const colores = useColores()
	const escucha = useEstadoEscucha()
	const [activa, setActiva] = useState(grabacionAutomaticaActiva)
	const [viva, setViva] = useState(servicioGrabacionVivo)
	const [todas, setTodas] = useState(() => TeseliaGrabaciones?.registraTodas?.() ?? true)
	const [conRegistro, setConRegistro] = useState(true)
	const [aviso, setAviso] = useState<string | null>(null)
	const [cap, setCap] = useState(() => TeseliaGrabaciones?.capacidadesControl?.() ?? null)

	const leer = useCallback(() => {
		setActiva(grabacionAutomaticaActiva())
		setViva(servicioGrabacionVivo())
		setCap(TeseliaGrabaciones?.capacidadesControl?.() ?? null)
		void permisoRegistro().then(setConRegistro)
	}, [])
	useEffect(() => {
		leer()
		const sub = AppState.addEventListener('change', e => {
			if (e === 'active') leer()
		})
		return () => sub.remove()
	}, [leer])

	if (Platform.OS !== 'android' || TeseliaGrabaciones?.grabacionAutomaticaActiva === undefined) return null

	const activar = async () => {
		setAviso(null)
		if (!(await pedirPermisos())) {
			setAviso('Hace falta permiso de micrófono y de teléfono para grabar las llamadas.')
			return
		}
		TeseliaGrabaciones?.abrirAjustesAccesibilidad()
	}

	const cambiarTodas = async (si: boolean) => {
		setTodas(si)
		TeseliaGrabaciones?.fijarRegistraTodas?.(si)
		if (si && !(await permisoRegistro())) {
			const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG).catch(
				() => null,
			)
			setConRegistro(r === PermissionsAndroid.RESULTS.GRANTED)
		}
	}

	// activada en ajustes pero el móvil ha parado el servicio: no graba
	const parada = activa && !viva
	// tras actualizar la app, el servicio no coge los permisos nuevos (ver la pantalla, gestos, captura)
	// hasta que se desactiva y se vuelve a activar una vez
	const sinSoporte = viva && cap !== null && cap.vivo && (!cap.ventana || !cap.gestos)

	return (
		<Tarjeta relleno="amplio" acento={viva ? colores.exito : colores.aviso}>
			<Texto variante="subtitulo">
				{viva
					? 'Grabación automática activada'
					: parada
						? 'La grabación está parada'
						: 'Activa la grabación automática'}
			</Texto>
			<Texto variante="suave">
				{viva
					? todas
						? 'Se graban y se suben solas las llamadas que hagas desde Teselia y las de tus clientes (las que te hacen y las que marcas a mano). Las llamadas personales no se suben: se borran al colgar.'
						: 'Las llamadas que hagas desde Teselia Equipo se graban y se suben solas.'
					: parada
						? 'El móvil ha parado el servicio de grabación (ahorro de batería). Desactívalo y vuelve a activarlo en Accesibilidad, y pon «Inicio automático» y batería «Sin restricciones» para Teselia Equipo.'
						: 'Para que la app grabe sola las llamadas. Pulsa «Activar», entra en «Apps descargadas» → «Grabación de llamadas de Teselia» y actívalo.'}
			</Texto>
			{aviso ? <Texto style={{ color: colores.peligro }}>{aviso}</Texto> : null}
			{viva ? null : (
				<Boton
					texto={parada ? 'Abrir Accesibilidad' : 'Activar'}
					icono="mic-outline"
					onPress={() => void activar()}
				/>
			)}
			{sinSoporte ? (
				<>
					<Texto style={{ color: colores.aviso }}>
						Falta un paso para el soporte remoto de Teselia: en Accesibilidad, desactiva «Grabación de llamadas
						de Teselia» y vuelve a activarlo (solo esta vez).
					</Texto>
					<Boton
						texto="Abrir Accesibilidad"
						icono="settings-outline"
						variante="secundario"
						onPress={() => TeseliaGrabaciones?.abrirAjustesAccesibilidad()}
					/>
				</>
			) : null}
			{TeseliaGrabaciones?.abrirInicioAutomatico ? (
				<Boton
					texto="Inicio automático (Xiaomi)"
					icono="flash-outline"
					variante="secundario"
					onPress={() => TeseliaGrabaciones?.abrirInicioAutomatico?.()}
				/>
			) : null}
			{TeseliaGrabaciones?.fijarRegistraTodas ? (
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
					<View style={{ flex: 1 }}>
						<Texto>Registrar también las llamadas de clientes (entrantes y marcadas a mano)</Texto>
						{todas && !conRegistro ? (
							<Texto variante="pequeno" style={{ color: colores.peligro }}>
								Falta el permiso del registro de llamadas: sin él no se sabe quién llama.
							</Texto>
						) : null}
					</View>
					<Switch value={todas} onValueChange={v => void cambiarTodas(v)} />
				</View>
			) : null}
			{cap !== null && viva ? (
				<Texto variante="pequeno">
					Soporte remoto de Teselia:{' '}
					{!(TeseliaGrabaciones?.controlAceptado?.() ?? false)
						? 'pendiente de aceptar'
						: sinSoporte
							? 'falta reactivar la accesibilidad'
							: 'activo'}
				</Texto>
			) : null}
			<Texto variante="pequeno">
				Llamadas desde el PC: {escucha.canal === 'SUBSCRIBED' ? 'conectado' : escucha.canal}
			</Texto>
			{escucha.ultimo ? (
				<Texto variante="pequeno" style={escucha.ultimo.error ? { color: colores.peligro } : undefined}>
					Último aviso ({new Date(escucha.ultimo.cuando).toLocaleTimeString('es-ES')}): {escucha.ultimo.texto}
				</Texto>
			) : null}
		</Tarjeta>
	)
}
