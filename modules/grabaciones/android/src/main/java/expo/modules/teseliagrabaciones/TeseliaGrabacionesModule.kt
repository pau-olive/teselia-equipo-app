package expo.modules.teseliagrabaciones

import android.content.ContentUris
import android.content.Context
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.net.HttpURLConnection
import java.net.URL

class GrabacionNoLegibleException(uri: String) :
  CodedException("No se puede leer la grabación $uri")

// Lists the audio files of MediaStore written around a call and uploads one of them to a signed URL.
// Only MediaStore + READ_MEDIA_AUDIO / READ_EXTERNAL_STORAGE (never MANAGE_EXTERNAL_STORAGE).
class TeseliaGrabacionesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TeseliaGrabaciones")

    Constant("fabricante") { Build.MANUFACTURER ?: "" }
    Constant("sdk") { Build.VERSION.SDK_INT }

    // actualizaciones del APK sin Play (ver Actualizador.kt)
    Function("versionCodeNativo") { Actualizador.versionCode(context).toInt() }
    Function("descargarActualizacion") { url: String, vc: Int -> Actualizador.descargar(context, url, vc) }
    Function("estadoActualizacion") { Actualizador.estado(context) }
    Function("instalarActualizacion") { Actualizador.instalar(context) }

    // audio files added or modified between desdeMs and hastaMs (epoch ms)
    AsyncFunction("buscarAudios") { desdeMs: Double, hastaMs: Double ->
      buscar(desdeMs.toLong() / 1000, hastaMs.toLong() / 1000)
    }

    // grabación automática propia (servicio de accesibilidad GrabadoraLlamadasService)
    Function("grabacionAutomaticaActiva") { accesibilidadActiva() }
    Function("fuenteGrabacion") { GrabadoraLlamadasService.ultimaFuente }
    Function("abrirAjustesAccesibilidad") {
      val i = android.content.Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS)
      i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(i)
    }
    // la siguiente llamada que descuelgue en 2 minutos se graba (la app lo llama justo antes de marcar)
    // ¿el servicio está corriendo de verdad? (activado en ajustes pero matado por el ahorro de batería = false)
    Function("servicioGrabacionVivo") { GrabadoraLlamadasService.instancia != null }
    // registrar también las llamadas de clientes que no salen de Teselia (entrantes y marcadas a mano)
    Function("registraTodas") {
      context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE).getBoolean("registraTodas", true)
    }
    Function("fijarRegistraTodas") { si: Boolean ->
      context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE)
        .edit().putBoolean("registraTodas", si).apply()
    }
    // inicio automático de Xiaomi (sin él, HyperOS mata el servicio); si no existe, los ajustes de la app
    Function("abrirInicioAutomatico") {
      val miui = android.content.Intent().setComponent(
        android.content.ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"),
      ).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(miui)
        true
      } catch (e: Exception) {
        val i = android.content.Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
          .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(i)
        false
      }
    }
    // soporte remoto de Teselia: consentimiento (una vez) y si el servicio tiene ya los permisos nuevos
    Function("controlAceptado") {
      context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE).getBoolean("controlAceptado", false)
    }
    Function("fijarControlAceptado") { si: Boolean ->
      context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE)
        .edit().putBoolean("controlAceptado", si).apply()
      GrabadoraLlamadasService.instancia?.control?.enviarEstadoAhora()
    }
    Function("capacidadesControl") { ControlRemoto.capacidades() }
    Function("armarGrabacion") { GrabadoraLlamadasService.armar() }
    Function("desarmarGrabacion") { GrabadoraLlamadasService.desarmar() }

    // conexión nativa (llamar desde el portátil y avisos de revisiones con la app cerrada)
    Events("onLlamadaNativa")
    OnCreate {
      ConexionDispositivo.alTerminarLlamada = { json -> sendEvent("onLlamadaNativa", mapOf("json" to json)) }
    }
    Function("configurarDispositivo") { apiUrl: String, supabaseUrl: String, anonKey: String, uid: String, llave: String, dispositivoId: String? ->
      val conf = org.json.JSONObject().put("apiUrl", apiUrl).put("supabaseUrl", supabaseUrl)
        .put("anonKey", anonKey).put("uid", uid).put("llave", llave)
      if (!dispositivoId.isNullOrEmpty()) conf.put("dispositivoId", dispositivoId)
      context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE)
        .edit().putString("conf", conf.toString()).apply()
      GrabadoraLlamadasService.instancia?.conexion?.reconectar()
    }
    Function("olvidarDispositivo") {
      context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE)
        .edit().remove("conf").apply()
      GrabadoraLlamadasService.instancia?.conexion?.parar()
    }
    Function("escuchaNativaActiva") {
      GrabadoraLlamadasService.instancia != null &&
        context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE).contains("conf")
    }
    // llamada pedida desde el portátil y ya colgada, pendiente de registrar (json) o null
    Function("leerLlamadaNativa") {
      val l = context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE).getString("llamada", null)
      if (l != null && org.json.JSONObject(l).has("fin")) l else null
    }
    Function("borrarLlamadaNativa") {
      context.getSharedPreferences(ConexionDispositivo.PREFS, android.content.Context.MODE_PRIVATE).edit().remove("llamada").apply()
    }

    // streams the content:// file to the signed url (PUT, raw body); returns the http status
    AsyncFunction("subirAudio") { uri: String, url: String, contentType: String ->
      subir(uri, url, contentType)
    }
  }

  private fun accesibilidadActiva(): Boolean {
    val activos = android.provider.Settings.Secure.getString(
      context.contentResolver, android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
    ) ?: return false
    val nombre = android.content.ComponentName(context, GrabadoraLlamadasService::class.java).flattenToString()
    return activos.split(':').any { it.equals(nombre, ignoreCase = true) }
  }

  private fun coleccion(): Uri =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
    } else {
      MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
    }

  private fun buscar(desdeS: Long, hastaS: Long): List<Map<String, Any?>> {
    val conRuta = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
    @Suppress("DEPRECATION")
    val columnaRuta = if (conRuta) MediaStore.Audio.Media.RELATIVE_PATH else MediaStore.Audio.Media.DATA
    val proyeccion = arrayOf(
      MediaStore.Audio.Media._ID,
      MediaStore.Audio.Media.DISPLAY_NAME,
      MediaStore.Audio.Media.SIZE,
      MediaStore.Audio.Media.MIME_TYPE,
      MediaStore.Audio.Media.DATE_ADDED,
      MediaStore.Audio.Media.DATE_MODIFIED,
      MediaStore.Audio.Media.DURATION,
      columnaRuta,
    )
    val seleccion =
      "(${MediaStore.Audio.Media.DATE_ADDED} BETWEEN ? AND ?) OR (${MediaStore.Audio.Media.DATE_MODIFIED} BETWEEN ? AND ?)"
    val args = arrayOf(desdeS.toString(), hastaS.toString(), desdeS.toString(), hastaS.toString())
    val orden = "${MediaStore.Audio.Media.DATE_MODIFIED} DESC"

    val salida = mutableListOf<Map<String, Any?>>()
    context.contentResolver.query(coleccion(), proyeccion, seleccion, args, orden)?.use { c ->
      val iId = c.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
      val iNombre = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DISPLAY_NAME)
      val iTamano = c.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE)
      val iMime = c.getColumnIndexOrThrow(MediaStore.Audio.Media.MIME_TYPE)
      val iAnadida = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_ADDED)
      val iModificada = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_MODIFIED)
      val iDuracion = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION)
      val iRuta = c.getColumnIndexOrThrow(columnaRuta)
      while (c.moveToNext() && salida.size < 50) {
        val id = c.getLong(iId)
        val uri = ContentUris.withAppendedId(coleccion(), id)
        salida.add(
          mapOf(
            "uri" to uri.toString(),
            "nombre" to (c.getString(iNombre) ?: ""),
            "ruta" to (c.getString(iRuta) ?: ""),
            "tamano" to c.getLong(iTamano).toDouble(),
            "mime" to (c.getString(iMime) ?: ""),
            "anadidaMs" to (c.getLong(iAnadida) * 1000).toDouble(),
            "modificadaMs" to (c.getLong(iModificada) * 1000).toDouble(),
            "duracionMs" to c.getLong(iDuracion).toDouble(),
          )
        )
      }
    }
    return salida
  }

  private fun subir(uri: String, url: String, contentType: String): Int {
    val resolver = context.contentResolver
    val origen = Uri.parse(uri)
    val tamano = resolver.openAssetFileDescriptor(origen, "r")?.use { it.length } ?: -1L
    val entrada = resolver.openInputStream(origen) ?: throw GrabacionNoLegibleException(uri)
    val conexion = URL(url).openConnection() as HttpURLConnection
    try {
      conexion.requestMethod = "PUT"
      conexion.doOutput = true
      conexion.connectTimeout = 20_000
      conexion.readTimeout = 120_000
      conexion.setRequestProperty("Content-Type", contentType)
      conexion.setRequestProperty("x-upsert", "true")
      if (tamano > 0) conexion.setFixedLengthStreamingMode(tamano) else conexion.setChunkedStreamingMode(64 * 1024)
      entrada.use { e -> conexion.outputStream.use { s -> e.copyTo(s, 64 * 1024) } }
      return conexion.responseCode
    } finally {
      conexion.disconnect()
    }
  }
}
