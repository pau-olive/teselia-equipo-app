import { subirGrabacionDe } from '@/grabaciones'
import { avisarSubirGrabacionIOS } from '@/grabaciones-ios'
import { alRegistrarLlamada } from '@/llamadas/llamar'

// en cuanto una llamada queda registrada en la ficha:
// android (samsung) busca y sube la grabación del marcador; iphone avisa para compartirla desde Notas.
// cada función no hace nada en la otra plataforma.
let conectado = false

export const conectarGrabaciones = (): void => {
	if (conectado) return
	conectado = true
	alRegistrarLlamada(llamada => {
		const id = String(llamada.id)
		void subirGrabacionDe(id, llamada.telefono, llamada.inicio, llamada.fin)
		void avisarSubirGrabacionIOS(id, llamada.nombre, {
			clienteId: String(llamada.clienteId),
			inicio: llamada.inicio,
			fin: llamada.fin,
		})
	})
}
