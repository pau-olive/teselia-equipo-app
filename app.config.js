// The OTA update server is not hard-coded: set EXPO_PUBLIC_UPDATES_URL (see .env.example) and
// expo-updates will read <url>/manifest. Without it, OTA updates stay disabled.
module.exports = ({ config }) => {
	const base = (process.env.EXPO_PUBLIC_UPDATES_URL ?? '').replace(/\/+$/, '')
	if (base === '') return config
	return { ...config, updates: { ...config.updates, enabled: true, url: `${base}/manifest` } }
}
