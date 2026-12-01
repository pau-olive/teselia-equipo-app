// la lista se recarga al volver si en el formulario se terminó una investigación
let version = 0

export const avisarCambioInvestigacion = (): void => {
	version += 1
}

export const versionInvestigaciones = (): number => version
