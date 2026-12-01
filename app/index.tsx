import { Redirect } from 'expo-router'

import { useSesion } from '@/auth/sesion'

// "/" has no screen of its own: send to the first tab or to the login
export default function Inicio() {
	const { estado } = useSesion()
	return <Redirect href={estado === 'dentro' ? '/clientes' : '/entrar'} />
}
