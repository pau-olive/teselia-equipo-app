import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import { useSyncExternalStore } from 'react'
import { Platform } from 'react-native'

import { peticion } from '@/api/cliente'

// identificador de ESTE móvil (uno por instalación): con varios móviles en la misma cuenta, la web
// elige en Sistema › Dispositivos en cuál suenan las llamadas pedidas desde el PC
const CLAVE = 'teselia:dispositivo-id'
// nombre que le pone el comercial al empezar («iPhone de Marta»): es el que sale en la web
const CLAVE_NOMBRE = 'teselia:dispositivo-nombre'

let cache: string | null = null

const uuid = (): string =>
	'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
		const r = (Math.random() * 16) | 0
		return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
	})

export const getDispositivoId = async (): Promise<string> => {
	if (cache !== null) return cache
	const guardado = await AsyncStorage.getItem(CLAVE).catch(() => null)
	if (guardado) {
		cache = guardado
		return guardado
	}
	const nuevo = uuid()
	await AsyncStorage.setItem(CLAVE, nuevo).catch(() => undefined)
	cache = nuevo
	return nuevo
}

// ¿suenan en este móvil las llamadas del PC? null = aún no se sabe. sinNombre = hay que preguntarlo
type EstadoDispositivo = { paraLlamar: boolean | null; nombre: string | null; sinNombre: boolean }
let estado: EstadoDispositivo = { paraLlamar: null, nombre: null, sinNombre: false }
const oyentes = new Set<() => void>()
const fijar = (nuevo: EstadoDispositivo): void => {
	estado = nuevo
	for (const o of oyentes) o()
}

export const useEstadoDispositivo = (): EstadoDispositivo =>
	useSyncExternalStore(
		o => {
			oyentes.add(o)
			return () => oyentes.delete(o)
		},
		() => estado,
	)

const versionApp = (): string => {
	const c = Constants.expoConfig
	const build = Platform.OS === 'android' ? c?.android?.versionCode : c?.ios?.buildNumber
	return [c?.version, build].filter(v => v !== undefined && v !== null && v !== '').join(' · ')
}

// nombre propuesto la primera vez (el del sistema: «iPhone de Marta», «POCO F5»…)
export const nombrePropuesto = (): string => Device.deviceName ?? Device.modelName ?? 'Mi móvil'

export const leerNombreGuardado = (): Promise<string | null> =>
	AsyncStorage.getItem(CLAVE_NOMBRE).catch(() => null)

// el comercial pone (o cambia) el nombre del móvil: se guarda aquí y se manda a la cuenta
export const guardarNombreDispositivo = async (nombre: string): Promise<void> => {
	const limpio = nombre.trim().slice(0, 60)
	if (limpio === '') return
	await AsyncStorage.setItem(CLAVE_NOMBRE, limpio).catch(() => undefined)
	fijar({ ...estado, nombre: limpio, sinNombre: false })
	await registrarDispositivo()
}

// se llama al entrar (sesión lista): da de alta / actualiza este móvil en la cuenta
export const registrarDispositivo = async (): Promise<void> => {
	const dispositivoId = await getDispositivoId()
	const modelo = Device.modelName ?? null
	const guardado = await leerNombreGuardado()
	const nombre = guardado ?? nombrePropuesto()
	const sinNombre = guardado === null
	try {
		const r = await peticion<{ ok?: boolean; paraLlamar?: boolean }>('POST', '/api/movil/dispositivos', {
			cuerpo: {
				dispositivoId,
				plataforma: Platform.OS,
				modelo,
				nombre,
				versionApp: versionApp(),
			},
		})
		fijar({ paraLlamar: typeof r.paraLlamar === 'boolean' ? r.paraLlamar : null, nombre, sinNombre })
	} catch {
		// servidor aún sin la ruta o sin red: se reintenta al volver a abrir la app
		fijar({ paraLlamar: null, nombre, sinNombre })
	}
}
