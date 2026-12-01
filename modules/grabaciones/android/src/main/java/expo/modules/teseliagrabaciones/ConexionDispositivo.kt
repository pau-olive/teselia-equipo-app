package expo.modules.teseliagrabaciones

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.telecom.TelecomManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

// Conexión del móvil con Teselia mientras vive el servicio de grabación (la app puede estar cerrada):
// - Realtime (canal llamar:<uid>): «Llamar en mi móvil» de la web → canjea el aviso con la llave
//   del dispositivo → marca con TelecomManager y arma la grabación. Al colgar deja la llamada en
//   las preferencias y avisa con una notificación que abre la app (la hoja de resultado).
// - Cada minuto pregunta si hay revisiones de llamada listas y avisa con una notificación.
class ConexionDispositivo(private val ctx: Context) {
  private val main = Handler(Looper.getMainLooper())
  private val http = OkHttpClient.Builder().pingInterval(25, TimeUnit.SECONDS).build()
  private var ws: WebSocket? = null
  private var ref = 0
  private var reintentoMs = 2000L
  private var parado = false
  private val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
  // soporte remoto (órdenes del servidor); lo pone el servicio
  @Volatile var control: ControlRemoto? = null
  @Volatile var conectado = false

  private fun conf(): JSONObject? = prefs.getString("conf", null)?.let { runCatching { JSONObject(it) }.getOrNull() }

  fun arrancar() {
    parado = false
    canales()
    conectar()
    main.removeCallbacks(sondeo)
    main.postDelayed(sondeo, 15_000)
  }

  fun parar() {
    parado = true
    main.removeCallbacksAndMessages(null)
    ws?.close(1000, "fin")
    ws = null
  }

  fun reconectar() {
    ws?.close(1000, "reconfigurar")
    ws = null
    reintentoMs = 2000L
    conectar()
  }

  private fun conectar() {
    if (parado || ws != null) return
    val c = conf() ?: return
    val url = c.getString("supabaseUrl").replace("https://", "wss://").trimEnd('/') +
      "/realtime/v1/websocket?apikey=" + c.getString("anonKey") + "&vsn=1.0.0"
    ws = http.newWebSocket(Request.Builder().url(url).build(), object : WebSocketListener() {
      override fun onOpen(webSocket: WebSocket, response: Response) {
        reintentoMs = 2000L
        conectado = true
        val payload = JSONObject()
          .put("config", JSONObject()
            .put("broadcast", JSONObject().put("ack", false).put("self", false))
            .put("presence", JSONObject().put("key", ""))
            .put("postgres_changes", JSONArray())
            .put("private", false))
          .put("access_token", c.getString("anonKey"))
        enviar(webSocket, "realtime:llamar:" + c.getString("uid"), "phx_join", payload)
        latido(webSocket)
        Log.i(TAG, "conectado al canal de llamadas")
      }

      override fun onMessage(webSocket: WebSocket, text: String) {
        val m = runCatching { JSONObject(text) }.getOrNull() ?: return
        if (m.optString("event") != "broadcast") return
        val p = m.optJSONObject("payload") ?: return
        // soporte remoto: hay órdenes nuevas para este móvil
        // con varios móviles en la misma cuenta, la web dice a cuál va (dispositivoId): los demás lo ignoran
        val destino = p.optJSONObject("payload")?.optString("dispositivoId").orEmpty()
        val mio = conf()?.optString("dispositivoId").orEmpty()
        if (destino.isNotEmpty() && mio.isNotEmpty() && destino != mio) return
        if (p.optString("event") == "control") { control?.despertar(); return }
        if (p.optString("event") != "llamar") return
        val datos = p.optJSONObject("payload") ?: return
        val token = datos.optString("token")
        val solicitud = datos.optString("solicitudId", token)
        if (token.isEmpty() || yaAtendida(solicitud)) return
        Thread { canjearYLlamar(token) }.start()
      }

      override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
        Log.w(TAG, "canal caído: ${t.message}")
        conectado = false
        anotarError("canal caído: ${t.message}")
        reintentar()
      }

      override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
        conectado = false
        if (reason != "reconfigurar" && reason != "fin") reintentar()
      }
    })
  }

  private fun reintentar() {
    ws = null
    if (parado) return
    main.postDelayed({ conectar() }, reintentoMs)
    reintentoMs = (reintentoMs * 2).coerceAtMost(60_000L)
  }

  private fun enviar(webSocket: WebSocket, topic: String, event: String, payload: JSONObject) {
    ref++
    webSocket.send(JSONObject().put("topic", topic).put("event", event).put("payload", payload).put("ref", ref.toString()).toString())
  }

  private fun latido(webSocket: WebSocket) {
    main.postDelayed({
      if (ws === webSocket && !parado) {
        enviar(webSocket, "phoenix", "heartbeat", JSONObject())
        latido(webSocket)
      }
    }, 25_000)
  }

  private fun yaAtendida(clave: String): Boolean {
    val vistas = prefs.getString("atendidas", "") ?: ""
    if (vistas.split(",").contains(clave)) return true
    prefs.edit().putString("atendidas", (vistas.split(",").takeLast(20) + clave).joinToString(",")).apply()
    return false
  }

  @Volatile private var ultimoCodigo = 0

  fun post(ruta: String, cuerpo: JSONObject): JSONObject? {
    val c = conf() ?: return null
    cuerpo.put("uid", c.getString("uid")).put("llave", c.getString("llave"))
    c.optString("dispositivoId").takeIf { it.isNotEmpty() }?.let { cuerpo.put("dispositivoId", it) }
    ultimoCodigo = 0
    val req = Request.Builder().url(c.getString("apiUrl").trimEnd('/') + ruta)
      .post(cuerpo.toString().toRequestBody("application/json".toMediaType())).build()
    return runCatching {
      http.newCall(req).execute().use { r ->
        val t = r.body?.string() ?: ""
        ultimoCodigo = r.code
        if (!r.isSuccessful) { Log.w(TAG, "$ruta → ${r.code} $t"); if (r.code != 409) anotarError("$ruta → ${r.code}"); null } else JSONObject(t)
      }
    }.getOrNull()
  }

  private fun canjearYLlamar(token: String) {
    val d = post("/api/movil/dispositivo/canjear", JSONObject().put("token", token))
    // 409 = la llamada es para otro móvil de la misma cuenta: nada que hacer
    if (d == null && ultimoCodigo == 409) return
    if (d == null) {
      notificar(ID_LLAMADA, "No se ha podido llamar", "La llamada pedida desde el portátil no se ha podido hacer.", null)
      return
    }
    val telefono = d.optString("telefono")
    val numero = telefono.filter { it.isDigit() || it == '+' }
    if (numero.isEmpty()) return
    if (ctx.checkSelfPermission(Manifest.permission.CALL_PHONE) != PackageManager.PERMISSION_GRANTED) {
      notificar(ID_LLAMADA, "Falta el permiso de llamadas", "Abre Teselia Equipo y dale permiso de teléfono.", null)
      return
    }
    // la llamada queda pendiente de registrar: la app la recoge al abrirse (hoja de resultado)
    prefs.edit().putString("llamada", JSONObject()
      .put("clienteId", d.optString("clienteId"))
      .put("nombre", d.optString("nombre"))
      .put("telefono", telefono)
      .put("numero", numero)
      .put("solicitudId", d.optString("solicitudId"))
      .put("pedidaEn", System.currentTimeMillis())
      .toString()).apply()
    GrabadoraLlamadasService.armar()
    main.post {
      try {
        val telecom = ctx.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
        telecom.placeCall(Uri.fromParts("tel", numero, null), Bundle())
      } catch (e: Exception) {
        Log.e(TAG, "no se pudo marcar", e)
        prefs.edit().remove("llamada").apply()
      }
    }
  }

  // el servicio avisa de los cambios de estado del teléfono
  fun alDescolgar() {
    val l = llamadaPendiente() ?: return
    if (!l.has("inicio")) prefs.edit().putString("llamada", l.put("inicio", System.currentTimeMillis()).toString()).apply()
  }

  fun alColgar() {
    val l = llamadaPendiente() ?: return
    if (l.has("fin") || !l.has("inicio")) return
    prefs.edit().putString("llamada", l.put("fin", System.currentTimeMillis()).toString()).apply()
    val grabacion = GrabadoraLlamadasService.ultimaGrabacion
    GrabadoraLlamadasService.ultimaGrabacion = null
    Thread { registrarYSubir(l, grabacion); control?.enviarEstadoAhora() }.start()
  }

  // registra la llamada en la ficha y sube la grabación sin tocar el móvil: el resultado
  // («lo ha cogido») se marca en la web. si algo falla, la app la recoge al abrirse (hoja)
  private fun registrarYSubir(l: JSONObject, grabacion: Uri?) {
    val tamano = grabacion?.let {
      runCatching { ctx.contentResolver.openFileDescriptor(it, "r")?.use { fd -> fd.statSize } }.getOrNull()
    } ?: 0L
    val r = post("/api/movil/dispositivo/llamada", JSONObject()
      .put("clienteId", l.optString("clienteId"))
      .put("telefono", l.optString("telefono"))
      .put("solicitudId", l.optString("solicitudId"))
      .put("inicio", l.optLong("inicio"))
      .put("fin", l.optLong("fin"))
      // ≥ 40 s descolgada: lo ha cogido (un buzón corta antes)
      .put("resultado", if (l.optLong("fin") - l.optLong("inicio") >= 40_000) "contesto" else JSONObject.NULL)
      .put("tamano", tamano))
    if (r == null) { falloRegistro(l); return }
    val llamadaId = r.optString("llamadaId")
    val uploadUrl = r.optString("uploadUrl")
    val path = r.optString("path")
    if (grabacion != null && tamano > 0 && uploadUrl.isNotEmpty() && path.isNotEmpty()) {
      val subida = runCatching {
        val con = java.net.URL(uploadUrl).openConnection() as java.net.HttpURLConnection
        con.requestMethod = "PUT"
        con.doOutput = true
        con.setRequestProperty("Content-Type", "audio/mp4")
        con.setRequestProperty("x-upsert", "true")
        con.setFixedLengthStreamingMode(tamano)
        ctx.contentResolver.openInputStream(grabacion)?.use { ins -> con.outputStream.use { ins.copyTo(it) } }
        val code = con.responseCode
        con.disconnect()
        code
      }.getOrDefault(0)
      if (subida in 200..299) post("/api/movil/dispositivo/grabacion", JSONObject().put("llamadaId", llamadaId).put("path", path))
      else Log.w(TAG, "subida de la grabación falló: $subida")
    }
    prefs.edit().remove("llamada").apply()
    notificar(ID_LLAMADA, "Llamada con ${l.optString("nombre")} registrada",
      "Marca en el PC cómo ha ido. Cuando la IA la escuche te avisaremos para revisarla.", null)
  }

  private fun falloRegistro(l: JSONObject) {
    alTerminarLlamada?.invoke(l.toString())
    notificar(ID_LLAMADA, "Llamada con ${l.optString("nombre")} terminada",
      "No se ha podido registrar sola: toca para apuntar el resultado.", "teselia://")
  }

  // registrar también las llamadas de clientes que no salen de Teselia (entrantes y marcadas a mano)
  fun registraTodas(): Boolean = prefs.getBoolean("registraTodas", true) && conf() != null

  fun alColgarAuto(direccion: String, inicio: Long, fin: Long, archivo: java.io.File?) {
    Thread { registrarAuto(direccion, inicio, fin, archivo); control?.enviarEstadoAhora() }.start()
  }

  // número de la última llamada, del registro de llamadas (sin permiso no se registra nada)
  private fun ultimoNumero(): String? {
    if (ctx.checkSelfPermission(Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) return null
    return runCatching {
      ctx.contentResolver.query(
        android.provider.CallLog.Calls.CONTENT_URI,
        arrayOf(android.provider.CallLog.Calls.NUMBER),
        null, null, android.provider.CallLog.Calls.DATE + " DESC",
      )?.use { c -> if (c.moveToFirst()) c.getString(0) else null }
    }.getOrNull()
  }

  private fun registrarAuto(direccion: String, inicio: Long, fin: Long, archivo: java.io.File?) {
    try {
      // el marcador escribe el registro de llamadas un instante después de colgar
      Thread.sleep(2500)
      val numero = ultimoNumero()
      if (numero.isNullOrBlank()) { Log.w(TAG, "llamada $direccion sin número (¿falta permiso del registro?)"); return }
      val tamano = archivo?.takeIf { it.exists() }?.length() ?: 0L
      // menos de 3 s descolgada no es una conversación
      val corta = direccion != "perdida" && fin - inicio < 3000
      val r = post("/api/movil/dispositivo/llamada-auto", JSONObject()
        .put("telefono", numero)
        .put("direccion", direccion)
        .put("inicio", inicio)
        .put("fin", fin)
        .put("tamano", if (corta) 0L else tamano)) ?: return
      val cliente = r.optJSONObject("cliente") ?: return // no es un cliente: no se sube nada
      val nombre = cliente.optString("nombre").ifBlank { numero }
      val llamadaId = r.optString("llamadaId")
      val uploadUrl = r.optString("uploadUrl")
      val path = r.optString("path")
      if (archivo != null && tamano > 0 && uploadUrl.isNotEmpty() && path.isNotEmpty() && uploadUrl != "null") {
        val subida = runCatching {
          val con = java.net.URL(uploadUrl).openConnection() as java.net.HttpURLConnection
          con.requestMethod = "PUT"
          con.doOutput = true
          con.setRequestProperty("Content-Type", "audio/mp4")
          con.setRequestProperty("x-upsert", "true")
          con.setFixedLengthStreamingMode(tamano)
          archivo.inputStream().use { ins -> con.outputStream.use { ins.copyTo(it) } }
          val code = con.responseCode
          con.disconnect()
          code
        }.getOrDefault(0)
        if (subida in 200..299) post("/api/movil/dispositivo/grabacion", JSONObject().put("llamadaId", llamadaId).put("path", path))
        else Log.w(TAG, "subida de la grabación automática falló: $subida")
      }
      when (direccion) {
        "perdida" -> notificar(ID_LLAMADA, "Llamada perdida de $nombre", "Apuntada en su ficha de Teselia.", null)
        "entrante" -> notificar(ID_LLAMADA, "Llamada de $nombre registrada", "Cuando la IA la escuche te avisaremos para revisarla.", null)
        else -> notificar(ID_LLAMADA, "Llamada con $nombre registrada", "Cuando la IA la escuche te avisaremos para revisarla.", null)
      }
    } catch (e: Exception) {
      Log.e(TAG, "registro automático falló", e)
    } finally {
      archivo?.delete()
    }
  }

  fun llamadaPendiente(): JSONObject? = prefs.getString("llamada", null)?.let { runCatching { JSONObject(it) }.getOrNull() }

  private val sondeo = object : Runnable {
    override fun run() {
      if (parado) return
      Thread {
        val r = post("/api/movil/dispositivo/revisiones", JSONObject())
        val items = r?.optJSONArray("items")
        if (items != null) {
          val avisadas = (prefs.getString("revisadas", "") ?: "").split(",").toMutableList()
          for (i in 0 until items.length()) {
            val it = items.getJSONObject(i)
            val id = it.optString("llamadaId")
            if (id.isEmpty() || avisadas.contains(id)) continue
            avisadas.add(id)
            notificar(id.hashCode(), "Llamada con ${it.optString("clienteNombre", "un cliente")} lista para revisar",
              "La IA ha sacado el resumen, las tareas y los envíos. Toca para confirmarlos.", "teselia://mas/revisiones/$id")
          }
          prefs.edit().putString("revisadas", avisadas.takeLast(50).joinToString(",")).apply()
        }
      }.start()
      main.postDelayed(this, 60_000)
    }
  }

  private fun canales() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val nm = ctx.getSystemService(NotificationManager::class.java)
      nm.createNotificationChannel(NotificationChannel(CANAL, "Llamadas de Teselia", NotificationManager.IMPORTANCE_HIGH))
    }
  }

  private fun notificar(id: Int, titulo: String, texto: String, enlace: String?) {
    if (Build.VERSION.SDK_INT >= 33 &&
      ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
    val intent = (if (enlace != null) Intent(Intent.ACTION_VIEW, Uri.parse(enlace)) else ctx.packageManager.getLaunchIntentForPackage(ctx.packageName))
      ?.apply { setPackage(ctx.packageName); addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
    val pi = intent?.let { PendingIntent.getActivity(ctx, id, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT) }
    val n = NotificationCompat.Builder(ctx, CANAL)
      .setSmallIcon(ctx.applicationInfo.icon)
      .setContentTitle(titulo)
      .setContentText(texto)
      .setStyle(NotificationCompat.BigTextStyle().bigText(texto))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true)
      .apply { if (pi != null) setContentIntent(pi) }
      .build()
    runCatching { NotificationManagerCompat.from(ctx).notify(id, n) }
  }

  companion object {
    private const val TAG = "TeseliaConexion"
    const val PREFS = "teselia_dispositivo"
    private const val CANAL = "teselia_llamadas"
    private const val ID_LLAMADA = 7001
    @Volatile var alTerminarLlamada: ((String) -> Unit)? = null
    // últimos errores (van en el estado que ve el servidor de Teselia)
    private val errores = ArrayDeque<String>()
    fun anotarError(e: String) {
      synchronized(errores) {
        errores.addLast(java.text.SimpleDateFormat("dd/MM HH:mm:ss", java.util.Locale.US).format(java.util.Date()) + " " + e.take(300))
        while (errores.size > 10) errores.removeFirst()
      }
    }
    fun ultimosErrores(): List<String> = synchronized(errores) { errores.toList() }
  }
}
