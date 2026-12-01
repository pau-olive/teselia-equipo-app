import { getShareExtensionKey } from 'expo-share-intent'

// la extensión «Teselia» (iPhone) abre la app con `teselia://dataUrl=teseliaShareKey?…`:
// expo-router no tiene esa ruta, así que se manda a la pantalla que sube la grabación
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
	try {
		if (path.includes(`dataUrl=${getShareExtensionKey()}`)) return '/grabacion-ios'
		return path
	} catch {
		return '/'
	}
}
