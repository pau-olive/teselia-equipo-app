import { useState } from 'react'

import { Segmentos } from '@/investigacion/segmentos'
import { GestionOcupas } from '@/ocupas/gestion'
import { RutaOcupas } from '@/ocupas/ruta'
import { Pantalla } from '@/ui'

type Apartado = 'gestion' | 'ruta'

// Ocupas (en la web /app/ocupas): Gestión (los ocupas como personas, con su fase) y Ruta (la ruta
// de visitas con el estado de ocupación de cada activo). Mismas dos pestañas y en el mismo orden
export default function Ocupas() {
	const [apartado, setApartado] = useState<Apartado>('gestion')
	// la pestaña Gestión lleva el número de ocupas registrados, como en la web
	const [registrados, setRegistrados] = useState<number | null>(null)

	const cabecera = (
		<Segmentos<Apartado>
			opciones={[
				{ valor: 'gestion', texto: registrados === null ? 'Gestión' : `Gestión · ${registrados}` },
				{ valor: 'ruta', texto: 'Ruta' },
			]}
			valor={apartado}
			onCambiar={setApartado}
		/>
	)

	return (
		<Pantalla titulo="Ocupas" scroll={false}>
			{apartado === 'gestion' ? (
				<GestionOcupas cabecera={cabecera} onRegistrados={setRegistrados} />
			) : (
				<RutaOcupas cabecera={cabecera} />
			)}
		</Pantalla>
	)
}
