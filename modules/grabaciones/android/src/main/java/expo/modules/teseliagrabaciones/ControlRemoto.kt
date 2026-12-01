package expo.modules.teseliagrabaciones

import android.Manifest
import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.accessibilityservice.GestureDescription
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Path
import android.graphics.Rect
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.util.Base64
import android.util.Log
import android.view.Display
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

// Soporte remoto de Teselia: el servidor deja órdenes para este móvil (ver la pantalla, captura,
// tocar, deslizar, escribir, teclas, abrir apps, estado) y el móvil las ejecuta con el servicio de
// accesibilidad. Se despierta con el evento `control` del canal Realtime y, por si acaso, pregunta
// cada minuto. Cada 5 min (y al conectar / al colgar) manda su estado. Nada de esto puede romper la
// grabación de llamadas: todo va en hilos aparte y con try/catch.
class ControlRemoto(private val svc: GrabadoraLlamadasService, private val conexion: ConexionDispositivo) {
  private val main = Handler(Looper.getMainLooper())
  private val trabajando = AtomicBoolean(false)
  private val prefs = svc.getSharedPreferences(ConexionDispositivo.PREFS, Context.MODE_PRIVATE)

  private val sondeo = object : Runnable {
    override fun run() {
      despertar()
      main.postDelayed(this, 60_000)
    }
  }
  private val latido = object : Runnable {
    override fun run() {
      enviarEstadoAhora()
      main.postDelayed(this, 300_000)
    }
  }

  fun arrancar() {
    main.removeCallbacks(sondeo)
    main.removeCallbacks(latido)
    main.postDelayed(sondeo, 20_000)
    main.postDelayed(latido, 8_000)
  }

  fun parar() {
    main.removeCallbacks(sondeo)
    main.removeCallbacks(latido)
  }

  fun enviarEstadoAhora() {
    Thread {
      try {
        conexion.post("/api/movil/dispositivo/estado", JSONObject().put("estado", estado()))
      } catch (e: Exception) {
        ConexionDispositivo.anotarError("estado: ${e.message}")
      }
    }.start()
  }

  // trae y ejecuta las órdenes pendientes (una a una) hasta que no quede ninguna
  fun despertar() {
    if (!trabajando.compareAndSet(false, true)) return
    Thread {
      try {
        repeat(100) {
          val r = conexion.post("/api/movil/dispositivo/control/siguiente", JSONObject()) ?: return@Thread
          val orden = r.optJSONObject("orden") ?: return@Thread
          ejecutar(orden)
        }
      } catch (e: Exception) {
        ConexionDispositivo.anotarError("control: ${e.message}")
      } finally {
        trabajando.set(false)
      }
    }.start()
  }

  private class Resultado(val ok: Boolean, val texto: String, val imagen: String? = null)

  private fun ejecutar(orden: JSONObject) {
    val id = orden.optString("id")
    val accion = orden.optString("accion")
    val args = orden.optJSONObject("args") ?: JSONObject()
    val res = try {
      if (accion != "estado" && !aceptado()) Resultado(false, "control no aceptado")
      else when (accion) {
        "pantalla" -> Resultado(true, pantalla())
        "captura" -> captura()
        "tocar" -> gesto(args.optDouble("x").toFloat(), args.optDouble("y").toFloat(), null, null, 60)
        "mantener" -> gesto(args.optDouble("x").toFloat(), args.optDouble("y").toFloat(), null, null, 900)
        "deslizar" -> gesto(
          args.optDouble("x1").toFloat(), args.optDouble("y1").toFloat(),
          args.optDouble("x2").toFloat(), args.optDouble("y2").toFloat(),
          args.optLong("ms", 300).coerceIn(50, 5000),
        )
        "escribir" -> escribir(args.optString("texto"), args.optBoolean("anadir", false))
        "tecla" -> tecla(args.optString("nombre"))
        "abrir" -> abrir(args.optString("paquete"))
        "estado" -> Resultado(true, estado().toString(2))
        "reconectar" -> {
          main.post { conexion.reconectar() }
          Resultado(true, "reconectando")
        }
        else -> Resultado(false, "acción desconocida: $accion")
      }
    } catch (e: Exception) {
      ConexionDispositivo.anotarError("$accion: ${e.message}")
      Resultado(false, "error: ${e.javaClass.simpleName}: ${e.message}")
    }
    var texto = res.texto
    if (texto.length > 200_000) texto = texto.substring(0, 200_000)
    conexion.post(
      "/api/movil/dispositivo/control/resultado",
      JSONObject().put("id", id).put("ok", res.ok).put("texto", texto).put("imagen", res.imagen ?: JSONObject.NULL),
    )
  }

  fun aceptado(): Boolean = prefs.getBoolean("controlAceptado", false)

  // ---------- pantalla ----------
  private fun tamanoPantalla(): Pair<Int, Int> {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val wm = svc.getSystemService(android.view.WindowManager::class.java)
      val b = wm.maximumWindowMetrics.bounds
      Pair(b.width(), b.height())
    } else {
      val m = svc.resources.displayMetrics
      Pair(m.widthPixels, m.heightPixels)
    }
  }

  private fun pantalla(): String {
    val (w, h) = tamanoPantalla()
    val raices = mutableListOf<AccessibilityNodeInfo>()
    try {
      // ventanas interactivas (app, barra de estado, teclado, diálogos del sistema)
      for (v in svc.windows) v.root?.let { raices.add(it) }
    } catch (_: Exception) {}
    if (raices.isEmpty()) svc.rootInActiveWindow?.let { raices.add(it) }
    val paquete = svc.rootInActiveWindow?.packageName?.toString() ?: raices.firstOrNull()?.packageName?.toString() ?: "?"
    val sb = StringBuilder("App: $paquete   pantalla ${w}x$h\n")
    sb.append("Formato: #n Tipo «texto» (descripción) [id] @x,y centro {acciones}\n")
    var n = 0
    val r = Rect()
    fun visita(nodo: AccessibilityNodeInfo, prof: Int) {
      if (prof > 60 || sb.length > 190_000) return
      if (nodo.isVisibleToUser) {
        val texto = nodo.text?.toString()?.replace("\n", " ")?.take(300)
        val desc = nodo.contentDescription?.toString()?.replace("\n", " ")?.take(200)
        val acciones = mutableListOf<String>()
        if (nodo.isClickable) acciones.add("toca")
        if (nodo.isLongClickable) acciones.add("mantener")
        if (nodo.isEditable) acciones.add("escribir")
        if (nodo.isScrollable) acciones.add("desplazable")
        if (nodo.isCheckable) acciones.add(if (nodo.isChecked) "marcado" else "sin marcar")
        if (nodo.isFocused) acciones.add("foco")
        if (!nodo.isEnabled) acciones.add("desactivado")
        if (!texto.isNullOrBlank() || !desc.isNullOrBlank() || acciones.isNotEmpty()) {
          nodo.getBoundsInScreen(r)
          val clase = nodo.className?.toString()?.substringAfterLast('.') ?: ""
          val idv = nodo.viewIdResourceName?.substringAfterLast('/')
          sb.append('#').append(n++).append(' ').append(clase)
          if (!texto.isNullOrBlank()) sb.append(" «").append(texto).append('»')
          if (!desc.isNullOrBlank()) sb.append(" (").append(desc).append(')')
          if (!idv.isNullOrBlank()) sb.append(" [").append(idv).append(']')
          sb.append(" @").append(r.centerX()).append(',').append(r.centerY())
          if (acciones.isNotEmpty()) sb.append(" {").append(acciones.joinToString(", ")).append('}')
          sb.append('\n')
        }
      }
      for (i in 0 until nodo.childCount) {
        val hijo = try { nodo.getChild(i) } catch (_: Exception) { null } ?: continue
        visita(hijo, prof + 1)
      }
    }
    for (raiz in raices) visita(raiz, 0)
    if (n == 0) sb.append("(no se ve ningún elemento: puede ser un juego, un vídeo, una pantalla protegida o la pantalla apagada; usa captura)\n")
    if (!(svc.getSystemService(Context.POWER_SERVICE) as PowerManager).isInteractive) sb.append("(PANTALLA APAGADA)\n")
    return sb.toString()
  }

  // ---------- captura ----------
  private fun captura(): Resultado {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return Resultado(false, "captura: hace falta Android 11 o superior")
    val latch = CountDownLatch(1)
    var bmp: Bitmap? = null
    var fallo: String? = null
    svc.takeScreenshot(Display.DEFAULT_DISPLAY, svc.mainExecutor, object : AccessibilityService.TakeScreenshotCallback {
      override fun onSuccess(s: AccessibilityService.ScreenshotResult) {
        try {
          val hb = s.hardwareBuffer
          val hw = Bitmap.wrapHardwareBuffer(hb, s.colorSpace)
          bmp = hw?.copy(Bitmap.Config.ARGB_8888, false)
          hb.close()
        } catch (e: Exception) { fallo = e.message }
        latch.countDown()
      }
      override fun onFailure(code: Int) {
        fallo = "código $code (¿falta reactivar la accesibilidad para la captura?)"
        latch.countDown()
      }
    })
    if (!latch.await(10, TimeUnit.SECONDS)) return Resultado(false, "captura: sin respuesta")
    val b = bmp ?: return Resultado(false, "captura: ${fallo ?: "vacía"}")
    val ancho = 720
    val esc = if (b.width > ancho) Bitmap.createScaledBitmap(b, ancho, (b.height.toLong() * ancho / b.width).toInt(), true) else b
    val out = ByteArrayOutputStream()
    esc.compress(Bitmap.CompressFormat.JPEG, 60, out)
    val (w, h) = tamanoPantalla()
    return Resultado(
      true,
      "captura ${esc.width}x${esc.height} (pantalla ${w}x$h: para tocar, multiplica por ${"%.3f".format(w.toFloat() / esc.width)})",
      Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP),
    )
  }

  // ---------- gestos ----------
  private fun gesto(x1: Float, y1: Float, x2: Float?, y2: Float?, ms: Long): Resultado {
    if (x1.isNaN() || y1.isNaN()) return Resultado(false, "faltan coordenadas")
    val path = Path().apply {
      moveTo(x1, y1)
      if (x2 != null && y2 != null && !x2.isNaN() && !y2.isNaN()) lineTo(x2, y2) else lineTo(x1 + 0.5f, y1 + 0.5f)
    }
    val g = GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0, ms)).build()
    val latch = CountDownLatch(1)
    var ok = false
    main.post {
      val lanzado = svc.dispatchGesture(g, object : AccessibilityService.GestureResultCallback() {
        override fun onCompleted(d: GestureDescription?) { ok = true; latch.countDown() }
        override fun onCancelled(d: GestureDescription?) { latch.countDown() }
      }, null)
      if (!lanzado) latch.countDown()
    }
    latch.await(ms + 5000, TimeUnit.MILLISECONDS)
    Thread.sleep(400)
    val app = svc.rootInActiveWindow?.packageName ?: "?"
    return if (ok) Resultado(true, "hecho. App ahora: $app")
    else Resultado(false, "el gesto no se completó (¿falta reactivar la accesibilidad para los gestos?). App: $app")
  }

  private fun escribir(texto: String, anadir: Boolean): Resultado {
    val raiz = svc.rootInActiveWindow ?: return Resultado(false, "no hay ventana activa")
    var campo = raiz.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
    if (campo == null || !campo.isEditable) campo = buscarEditable(raiz)
    val c = campo ?: return Resultado(false, "no hay ningún campo de texto con el foco")
    val previo = if (anadir && !(Build.VERSION.SDK_INT >= 26 && c.isShowingHintText)) c.text?.toString() ?: "" else ""
    val b = Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, previo + texto) }
    val ok = c.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b)
    return Resultado(ok, if (ok) "escrito" else "el campo no aceptó el texto")
  }

  private fun buscarEditable(n: AccessibilityNodeInfo): AccessibilityNodeInfo? {
    if (n.isEditable && n.isFocused) return n
    for (i in 0 until n.childCount) {
      val h = n.getChild(i) ?: continue
      buscarEditable(h)?.let { return it }
    }
    return null
  }

  private fun tecla(nombre: String): Resultado {
    val accion = when (nombre) {
      "atras" -> AccessibilityService.GLOBAL_ACTION_BACK
      "inicio" -> AccessibilityService.GLOBAL_ACTION_HOME
      "recientes" -> AccessibilityService.GLOBAL_ACTION_RECENTS
      "notificaciones" -> AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS
      "ajustes_rapidos" -> AccessibilityService.GLOBAL_ACTION_QUICK_SETTINGS
      "bloquear" -> if (Build.VERSION.SDK_INT >= 28) AccessibilityService.GLOBAL_ACTION_LOCK_SCREEN else return Resultado(false, "bloquear: Android 9+")
      else -> return Resultado(false, "tecla desconocida: $nombre")
    }
    val latch = CountDownLatch(1)
    var ok = false
    main.post { ok = svc.performGlobalAction(accion); latch.countDown() }
    latch.await(3, TimeUnit.SECONDS)
    Thread.sleep(400)
    return Resultado(ok, "pulsado $nombre. App ahora: ${svc.rootInActiveWindow?.packageName ?: "?"}")
  }

  private fun abrir(paquete: String): Resultado {
    val i = svc.packageManager.getLaunchIntentForPackage(paquete) ?: return Resultado(false, "no está instalada: $paquete")
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    main.post { try { svc.startActivity(i) } catch (e: Exception) { ConexionDispositivo.anotarError("abrir: ${e.message}") } }
    Thread.sleep(1500)
    val ahora = svc.rootInActiveWindow?.packageName?.toString() ?: "?"
    return Resultado(true, if (ahora == paquete) "abierta $paquete" else "pedido abrir $paquete; en pantalla: $ahora (Android puede bloquear abrir apps desde segundo plano)")
  }

  // ---------- estado ----------
  fun estado(): JSONObject {
    val pm = svc.packageManager
    val vc = try {
      val pi = pm.getPackageInfo(svc.packageName, 0)
      if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else @Suppress("DEPRECATION") pi.versionCode.toLong()
    } catch (_: Exception) { -1L }
    fun permiso(p: String) = svc.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED
    val bm = svc.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
    val power = svc.getSystemService(Context.POWER_SERVICE) as PowerManager
    val red = try {
      val cm = svc.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
      val cap = cm.getNetworkCapabilities(cm.activeNetwork)
      when {
        cap == null -> "sin red"
        cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
        cap.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "datos"
        else -> "otra"
      }
    } catch (_: Exception) { "?" }
    val cap = try { svc.serviceInfo?.capabilities ?: 0 } catch (_: Exception) { 0 }
    return JSONObject()
      .put("versionCode", vc)
      .put("servicioVivo", GrabadoraLlamadasService.instancia != null)
      .put("accesibilidad", true)
      .put("permisos", JSONObject()
        .put("microfono", permiso(Manifest.permission.RECORD_AUDIO))
        .put("telefono", permiso(Manifest.permission.READ_PHONE_STATE))
        .put("llamadas", permiso(Manifest.permission.CALL_PHONE))
        .put("registroLlamadas", permiso(Manifest.permission.READ_CALL_LOG))
        .put("notificaciones", if (Build.VERSION.SDK_INT >= 33) permiso(Manifest.permission.POST_NOTIFICATIONS) else true))
      .put("registraTodas", prefs.getBoolean("registraTodas", true))
      .put("bateria", bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY))
      .put("cargando", bm.isCharging)
      .put("ahorroBateria", !power.isIgnoringBatteryOptimizations(svc.packageName))
      .put("red", red)
      .put("conectadoPc", conexion.conectado)
      .put("ultimaGrabacion", prefs.getLong("ultimaGrabacionEn", 0L).takeIf { it > 0 }?.let { fechaIso(it) } ?: JSONObject.NULL)
      .put("modelo", "${Build.MANUFACTURER} ${Build.MODEL}")
      .put("android", "${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})")
      .put("pantallaEncendida", power.isInteractive)
      .put("control", JSONObject()
        .put("aceptado", aceptado())
        .put("ventana", cap and AccessibilityServiceInfo.CAPABILITY_CAN_RETRIEVE_WINDOW_CONTENT != 0)
        .put("gestos", cap and AccessibilityServiceInfo.CAPABILITY_CAN_PERFORM_GESTURES != 0)
        .put("captura", Build.VERSION.SDK_INT >= 30 && cap and AccessibilityServiceInfo.CAPABILITY_CAN_TAKE_SCREENSHOT != 0))
      .put("errores", JSONArray(ConexionDispositivo.ultimosErrores()))
  }

  private fun fechaIso(ms: Long): String =
    java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", java.util.Locale.US).format(java.util.Date(ms))

  companion object {
    private const val TAG = "TeseliaControl"
    // ¿el servicio tiene ya los permisos nuevos (ver ventanas, gestos, captura)? tras actualizar la
    // app hace falta desactivar y volver a activar la accesibilidad una vez para que los coja
    fun capacidades(): Map<String, Boolean> {
      val s = GrabadoraLlamadasService.instancia ?: return mapOf("vivo" to false, "ventana" to false, "gestos" to false, "captura" to false)
      val cap = try { s.serviceInfo?.capabilities ?: 0 } catch (_: Exception) { 0 }
      return mapOf(
        "vivo" to true,
        "ventana" to (cap and AccessibilityServiceInfo.CAPABILITY_CAN_RETRIEVE_WINDOW_CONTENT != 0),
        "gestos" to (cap and AccessibilityServiceInfo.CAPABILITY_CAN_PERFORM_GESTURES != 0),
        "captura" to (Build.VERSION.SDK_INT >= 30 && cap and AccessibilityServiceInfo.CAPABILITY_CAN_TAKE_SCREENSHOT != 0),
      )
    }
  }
}
