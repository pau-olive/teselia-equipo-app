import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { getInvestigaciones } from '@/api/investigacion'
import { useListaPaginada } from '@/hooks/use-lista-paginada'
import { EsqueletoLista } from '@/investigacion/esqueleto'
import { versionInvestigaciones } from '@/investigacion/memoria'
import { Segmentos } from '@/investigacion/segmentos'
import { TarjetaInvestigacion } from '@/investigacion/tarjeta-investigacion'
import { ESPACIO, Lista, Pantalla, Texto } from '@/ui'

import type { EstadoListaInvestigacion, InvestigacionResumen } from '@/api/investigacion'

const PESTANAS: { valor: EstadoListaInvestigacion; texto: string }[] = [
	{ valor: 'pendientes', texto: 'Pendientes' },
	{ valor: 'hechas', texto: 'Hechas' },
]

// visitas de investigación: las que tocan (con «Cómo llegar») y las ya hechas
export default function Investigaciones() {
	const router = useRouter()
	const [estado, setEstado] = useState<EstadoListaInvestigacion>('pendientes')
	const lista = useListaPaginada(p => getInvestigaciones({ ...p, estado }), [estado])

	// al volver de terminar una investigación, la lista se pone al día
	const versionVista = useRef(versionInvestigaciones())
	useFocusEffect(
		useCallback(() => {
			if (versionVista.current === versionInvestigaciones()) return
			versionVista.current = versionInvestigaciones()
			lista.recargar()
			// eslint-disable-next-line react-hooks/exhaustive-deps
		}, []),
	)

	const abrir = (i: InvestigacionResumen) =>
		router.push({
			pathname: '/mas/investigacion/[activoId]',
			params: { activoId: i.activoId, titulo: i.titulo },
		})

	const cabecera = (
		<View style={estilos.cabecera}>
			<Segmentos opciones={PESTANAS} valor={estado} onCambiar={setEstado} />
			{!lista.cargando && lista.error === null && lista.total > 0 ? (
				<Texto variante="pequeno">
					{estado === 'pendientes'
						? lista.total === 1
							? '1 visita por hacer'
							: `${lista.total} visitas por hacer`
						: lista.total === 1
							? '1 investigación hecha'
							: `${lista.total} investigaciones hechas`}
				</Texto>
			) : null}
		</View>
	)

	return (
		<Pantalla titulo="Investigación" scroll={false}>
			{lista.cargando && lista.datos.length === 0 ? (
				<View style={estilos.esqueleto}>
					{cabecera}
					<EsqueletoLista />
				</View>
			) : (
				<Lista
					{...lista}
					onRecargar={lista.recargar}
					onCargarMas={lista.cargarMas}
					claveDe={i => i.activoId}
					renderItem={i => <TarjetaInvestigacion item={i} onAbrir={() => abrir(i)} />}
					cabecera={cabecera}
					vacio={
						estado === 'pendientes'
							? {
									titulo: 'No tienes visitas pendientes',
									texto: 'Cuando te programen una investigación aparecerá aquí.',
									icono: 'search-outline',
								}
							: {
									titulo: 'Todavía no hay investigaciones hechas',
									icono: 'checkmark-done-outline',
								}
					}
				/>
			)}
		</Pantalla>
	)
}

const estilos = StyleSheet.create({
	cabecera: { gap: ESPACIO.s + 4, marginBottom: ESPACIO.xs },
	esqueleto: {
		paddingHorizontal: ESPACIO.m + ESPACIO.xs,
		paddingTop: ESPACIO.m,
		gap: ESPACIO.m - ESPACIO.xs,
	},
})
