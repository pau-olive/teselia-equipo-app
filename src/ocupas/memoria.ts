// Gestión se recarga al volver si en la ficha o al registrar cambió algún ocupa
let version = 0

export const avisarCambioOcupas = (): void => {
	version += 1
}

export const versionOcupas = (): number => version
