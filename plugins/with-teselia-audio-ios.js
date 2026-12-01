// config plugin (solo iOS): parchea la Share Extension que genera expo-share-intent para que acepte
// el audio que comparte la app Notas («Compartir audio» de una grabación de llamada de iOS 18.1+).
//
// por qué: el ShareViewController de expo-share-intent solo copia ficheros que llegan como
// `public.file-url`; Notas entrega el audio como representación de fichero `com.apple.m4a-audio`
// (conforma a `public.audio`), sin file-url, y la extensión acababa en «content type not handle».
// aquí se añade una rama de audio que va antes que todas las demás: copia el audio a un temporal y
// lo pasa al mismo flujo de ficheros (copia al App Group + abre la app con el deep link de siempre).
//
// va en `withFinalizedMod` porque expo-share-intent escribe el .swift dentro de su mod de xcodeproj,
// así que hay que tocarlo cuando ya existe.
const fs = require('node:fs')
const path = require('node:path')
const { withFinalizedMod } = require('expo/config-plugins')

const MARCA = '// teselia-audio-ios'

const RAMA = `        ${MARCA}: el audio (Notas, Archivos, Notas de voz) va antes que el resto de tipos
        if attachment.hasItemConformingToTypeIdentifier(UTType.audio.identifier) {
          await handleAudioTeselia(content: content, attachment: attachment, index: index)
        } else `

const FUNCION = `
  ${MARCA}: Notas da el audio como representación de fichero (m4a) y no como file-url
  private func handleAudioTeselia(content: NSExtensionItem, attachment: NSItemProvider, index: Int) async {
    let tipo = attachment.registeredTypeIdentifiers.first { UTType($0)?.conforms(to: .audio) ?? false }
      ?? UTType.audio.identifier
    let extensionPorDefecto = UTType(tipo)?.preferredFilenameExtension ?? "m4a"
    attachment.loadFileRepresentation(forTypeIdentifier: tipo) { url, error in
      // la url solo vale dentro de este bloque: se copia ya a un temporal propio
      var copia: URL? = nil
      if let url = url {
        let ext = url.pathExtension.isEmpty ? extensionPorDefecto : url.pathExtension
        let base = url.deletingPathExtension().lastPathComponent
        let nombre = (base.isEmpty ? UUID().uuidString : base) + "." + ext
        let carpeta = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: carpeta, withIntermediateDirectories: true)
        let destino = carpeta.appendingPathComponent(nombre)
        if Self.copyFile(at: url, to: destino) { copia = destino }
      }
      let copiaFinal = copia
      Task { @MainActor in
        if let copiaFinal = copiaFinal {
          await self.handleFileURL(content: content, url: copiaFinal, index: index)
        } else {
          NSLog("[ERROR] Cannot load audio content \\(String(describing: error))")
          self.dismissWithError(message: "No se ha podido leer el audio")
        }
      }
    }
  }

  private func handleFileURL(`

const parchea = codigo => {
	if (codigo.includes(MARCA)) return codigo
	const ancla = '        if attachment.hasItemConformingToTypeIdentifier(imageContentType) {'
	const anclaFuncion = '\n  private func handleFileURL('
	if (!codigo.includes(ancla) || !codigo.includes(anclaFuncion)) {
		throw new Error(
			'[with-teselia-audio-ios] el ShareViewController.swift de expo-share-intent ha cambiado: revisa el parche',
		)
	}
	return codigo.replace(ancla, RAMA + ancla.trimStart()).replace(anclaFuncion, FUNCION)
}

const withTeseliaAudioIos = (config, { nombreExtension = 'ShareExtension' } = {}) =>
	withFinalizedMod(config, [
		'ios',
		async cfg => {
			const fichero = path.join(
				cfg.modRequest.platformProjectRoot,
				nombreExtension,
				'ShareViewController.swift',
			)
			if (!fs.existsSync(fichero)) {
				throw new Error(`[with-teselia-audio-ios] no existe ${fichero} (¿falta expo-share-intent?)`)
			}
			fs.writeFileSync(fichero, parchea(fs.readFileSync(fichero, 'utf8')))
			return cfg
		},
	])

module.exports = withTeseliaAudioIos
module.exports.parchea = parchea
