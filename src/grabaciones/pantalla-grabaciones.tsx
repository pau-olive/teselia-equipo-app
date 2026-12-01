import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState } from 'react'
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native'

import {
	borrarTerminados,
	escucharCola,
	estadoPermiso,
	grabacionesDisponibles,
	pedirPermiso,
	procesarCola,
} from '@/grabaciones'
import { Aviso, Boton, ESPACIO, Etiqueta, Pantalla, RADIO, Seccion, Tarjeta, Texto, useColores } from '@/ui'

import { FilaEsteDispositivo } from '@/dispositivo/fila'
import { TarjetaGrabacionAutomatica } from '@/grabaciones/grabacion-automatica'

import type { EstadoPermiso, EstadoTrabajo, Trabajo } from '@/grabaciones'
import type { ComponentProps } from 'react'

const PASOS_SAMSUNG = [
	'Abre la app «Teléfono» de Samsung (la del icono verde).',
	'Toca los tres puntos (⋮) de arriba a la derecha y entra en «Ajustes».',
	'Entra en «Grabar llamadas».',
	'Activa «Grabar llamadas automáticamente».',
	'Elige «Todas las llamadas».',
	'Listo: al colgar, esta app encuentra la grabación y la sube sola a la ficha del cliente.',
]

type Tono = 'neutro' | 'marca' | 'exito' | 'peligro' | 'aviso'
type NombreIcono = ComponentProps<typeof Ionicons>['name']

// cómo se ve cada estado de la cola: texto de la etiqueta, tono e icono del cuadrado
const ASPECTO_ESTADO: Record<EstadoTrabajo, { texto: string; tono: Tono; icono: NombreIcono }> = {
	esperando: { texto: 'Pendiente', tono: 'neutro', icono: 'time-outline' },
	sin_permiso: { texto: 'Falta el permiso', tono: 'aviso', icono: 'lock-closed-outline' },
	subiendo: { texto: 'Subiendo…', tono: 'marca', icono: 'cloud-upload-outline' },
	subida: { texto: 'Subida', tono: 'exito', icono: 'checkmark-circle-outline' },
	sin_grabacion: { texto: 'Sin grabación', tono: 'aviso', icono: 'mic-off-outline' },
	error: { texto: 'No se ha podido subir', tono: 'peligro', icono: 'alert-circle-outline' },
}

const hora = (ms: number): string =>
	new Date(ms).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

const FilaTrabajo = ({ trabajo }: { trabajo: Trabajo }) => {
	const colores = useColores()
	const aspecto = ASPECTO_ESTADO[trabajo.estado]
	const color = {
		neutro: { fondo: colores.superficieSuave, icono: colores.textoSuave },
		marca: { fondo: colores.primarioSuave, icono: colores.primario },
		exito: { fondo: colores.exitoSuave, icono: colores.exito },
		peligro: { fondo: colores.peligroSuave, icono: colores.peligro },
		aviso: { fondo: colores.avisoSuave, icono: colores.aviso },
	}[aspecto.tono]
	return (
		<Tarjeta
			acento={aspecto.tono === 'peligro' ? colores.peligro : aspecto.tono === 'aviso' ? colores.aviso : undefined}
		>
			<View style={estilos.fila}>
				<View style={[estilos.cuadro, { backgroundColor: color.fondo }]}>
					<Ionicons name={aspecto.icono} size={24} color={color.icono} />
				</View>
				<View style={estilos.textos}>
					<Texto variante="subtitulo" numberOfLines={1}>
						{trabajo.telefono ?? 'Sin número'}
					</Texto>
					<Texto variante="pequeno">Llamada del {hora(trabajo.inicioMs)}</Texto>
				</View>
			</View>
			<Etiqueta texto={aspecto.texto} tono={aspecto.tono} punto={trabajo.estado === 'subiendo'} />
			{trabajo.mensaje === null ? null : <Texto variante="suave">{trabajo.mensaje}</Texto>}
		</Tarjeta>
	)
}

export default function PantallaGrabaciones() {
	const colores = useColores()
	const disponible = grabacionesDisponibles()
	const [permiso, setPermiso] = useState<EstadoPermiso | null>(null)
	const [cola, setCola] = useState<Trabajo[]>([])
	const [reintentando, setReintentando] = useState(false)

	useEffect(() => {
		const leer = () => void estadoPermiso().then(setPermiso)
		leer()
		// the permission may change in the phone settings while the app is in the background
		const sub = AppState.addEventListener('change', estado => {
			if (estado === 'active') leer()
		})
		const dejar = escucharCola(setCola)
		return () => {
			sub.remove()
			dejar()
		}
	}, [])

	const pedir = async () => {
		const nuevo = await pedirPermiso()
		setPermiso(nuevo)
		if (nuevo === 'concedido') void procesarCola(true)
	}

	const reintentar = async () => {
		setReintentando(true)
		try {
			await procesarCola(true)
		} finally {
			setReintentando(false)
		}
	}

	if (Platform.OS !== 'android') {
		return (
			<Pantalla titulo="Grabaciones">
				<Tarjeta relleno="amplio">
					<Medallon icono="logo-apple" fondo={colores.primarioSuave} color={colores.primario} />
					<Texto variante="subtitulo">En iPhone no hay grabación automática</Texto>
					<Texto variante="suave">
						El iPhone no deja grabar llamadas a otras apps. Las llamadas se registran en la ficha igualmente,
						sin audio.
					</Texto>
				</Tarjeta>
			</Pantalla>
		)
	}

	const pendientes = cola.filter(t => t.estado === 'esperando' || t.estado === 'sin_permiso' || t.estado === 'subiendo')
	const hechos = cola.filter(t => !pendientes.includes(t))
	const concedido = permiso === 'concedido'

	return (
		<Pantalla titulo="Grabaciones">
			<FilaEsteDispositivo />
			<TarjetaGrabacionAutomatica />
			{disponible ? null : (
				<Aviso tono="aviso" titulo="Hace falta la app instalada">
					Esta versión de prueba no puede leer las grabaciones. Instala la app «Teselia Equipo» completa.
				</Aviso>
			)}

			<Tarjeta
				relleno="amplio"
				acento={permiso === null ? undefined : concedido ? colores.exito : colores.peligro}
			>
				<View style={estilos.fila}>
					<Medallon
						icono={permiso === null ? 'mic-outline' : concedido ? 'checkmark-circle' : 'alert-circle'}
						fondo={permiso === null ? colores.superficieSuave : concedido ? colores.exitoSuave : colores.peligroSuave}
						color={permiso === null ? colores.textoSuave : concedido ? colores.exito : colores.peligro}
					/>
					<View style={estilos.textos}>
						<Texto variante="subtitulo">
							{permiso === null
								? 'Comprobando el permiso…'
								: concedido
									? 'Permiso concedido'
									: 'Falta el permiso de audios'}
						</Texto>
						{permiso === null ? null : (
							<Etiqueta
								texto={concedido ? 'Todo listo' : 'Hay que activarlo'}
								tono={concedido ? 'exito' : 'peligro'}
								punto
							/>
						)}
					</View>
				</View>
				{permiso === null ? null : (
					<Texto variante="suave">
						{concedido
							? 'La app puede encontrar y subir las grabaciones de tus llamadas.'
							: 'Sin este permiso la app no puede encontrar las grabaciones.'}
					</Texto>
				)}
				{permiso === 'denegado' ? (
					<Boton texto="Dar permiso" icono="lock-open-outline" onPress={() => void pedir()} />
				) : null}
				{permiso === 'bloqueado' ? (
					<>
						<Aviso tono="aviso" titulo="Está bloqueado">
							Abre los ajustes, entra en «Permisos» → «Música y audio» y elige «Permitir».
						</Aviso>
						<Boton texto="Abrir ajustes" icono="settings-outline" onPress={() => void Linking.openSettings()} />
					</>
				) : null}
			</Tarjeta>

			<Seccion titulo={`Pendientes de subir (${pendientes.length})`}>
				{pendientes.length === 0 ? (
					<Tarjeta variante="plana">
						<View style={estilos.fila}>
							<Medallon icono="cloud-done-outline" fondo={colores.primarioSuave} color={colores.primario} />
							<View style={estilos.textos}>
								<Texto variante="fuerte">Nada pendiente</Texto>
								<Texto variante="suave">Todas las grabaciones están al día.</Texto>
							</View>
						</View>
					</Tarjeta>
				) : (
					<>
						{pendientes.map(t => (
							<FilaTrabajo key={t.llamadaId} trabajo={t} />
						))}
						<Boton
							texto="Reintentar ahora"
							icono="refresh"
							variante="secundario"
							cargando={reintentando}
							onPress={() => void reintentar()}
						/>
					</>
				)}
			</Seccion>

			{hechos.length === 0 ? null : (
				<Seccion titulo="Últimas">
					{hechos.map(t => (
						<FilaTrabajo key={t.llamadaId} trabajo={t} />
					))}
					<Boton
						texto="Limpiar la lista"
						icono="trash-outline"
						variante="secundario"
						onPress={() => void borrarTerminados()}
					/>
				</Seccion>
			)}

			<Seccion titulo="Activar en Samsung">
				<Tarjeta relleno="amplio">
					{PASOS_SAMSUNG.map((paso, i) => (
						<View key={paso} style={estilos.paso}>
							<View style={[estilos.numero, { backgroundColor: colores.primarioSuave }]}>
								<Texto variante="fuerte" style={{ color: colores.primario }}>
									{i + 1}
								</Texto>
							</View>
							<Texto style={estilos.textos}>{paso}</Texto>
						</View>
					))}
					<Aviso tono="info">
						Las grabaciones quedan en «Mis archivos» → «Almacenamiento interno» → «Recordings» → «Call». No
						las borres hasta que aquí salgan como «Subida».
					</Aviso>
				</Tarjeta>
			</Seccion>
		</Pantalla>
	)
}

// cuadrado redondeado con el icono de un estado
const Medallon = ({ icono, fondo, color }: { icono: NombreIcono; fondo: string; color: string }) => (
	<View style={[estilos.medallon, { backgroundColor: fondo }]}>
		<Ionicons name={icono} size={28} color={color} />
	</View>
)

const estilos = StyleSheet.create({
	fila: { flexDirection: 'row', alignItems: 'center', gap: ESPACIO.m },
	textos: { flex: 1, gap: ESPACIO.xs },
	cuadro: {
		width: 44,
		height: 44,
		borderRadius: RADIO.s + 4,
		alignItems: 'center',
		justifyContent: 'center',
	},
	medallon: {
		width: 52,
		height: 52,
		borderRadius: RADIO.m,
		alignItems: 'center',
		justifyContent: 'center',
	},
	paso: { flexDirection: 'row', gap: ESPACIO.m, alignItems: 'flex-start' },
	numero: {
		width: 32,
		height: 32,
		borderRadius: RADIO.total,
		alignItems: 'center',
		justifyContent: 'center',
	},
})
