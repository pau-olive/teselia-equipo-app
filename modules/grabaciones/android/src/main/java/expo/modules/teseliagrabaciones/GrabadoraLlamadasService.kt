package expo.modules.teseliagrabaciones

import android.accessibilityservice.AccessibilityService
import android.content.ContentValues
import android.content.Context
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.provider.MediaStore
import android.telephony.PhoneStateListener
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// Grabación automática de las llamadas hechas desde Teselia Equipo (Android).
// Desde Android 10 una app normal no puede grabar el audio de una llamada; un servicio de
// accesibilidad activado por el usuario sí (excepción de captura concurrente de Android). La app
// «arma» la grabación justo antes de marcar (armar()); cuando el teléfono pasa a OFFHOOK se graba
// y al colgar el audio queda en Recordings/Call/ como «Grabación de llamada_yyMMdd_HHmmss.m4a»,
// la misma carpeta y nombre que el marcador de Samsung: la cola de subida de la app lo encuentra
// y lo sube sola. Las llamadas que no salen de la app (personales) NO se graban.
class GrabadoraLlamadasService : AccessibilityService() {
  private var recorder: MediaRecorder? = null
  private var pfd: ParcelFileDescriptor? = null
  private var uri: Uri? = null
  private var callback: Any? = null
  // llamada no pedida desde Teselia (te llama un cliente o marcas a mano): se graba en un archivo
  // privado de la app y al colgar se pregunta al servidor si el número es de un cliente; si no lo
  // es, se borra sin subirse
  private var archivoAuto: java.io.File? = null
  private var direccionAuto: String? = null
  private var inicioAuto = 0L
  private var sonandoDesde = 0L
  private var descolgada = false
  private val main = Handler(Looper.getMainLooper())

  var conexion: ConexionDispositivo? = null
  var control: ControlRemoto? = null

  override fun onServiceConnected() {
    instancia = this
    escucharTelefono()
    conexion = ConexionDispositivo(this).also { it.arrancar() }
    try {
      control = ControlRemoto(this, conexion!!).also { conexion?.control = it; it.arrancar() }
    } catch (e: Exception) {
      Log.w(TAG, "soporte remoto no arrancó", e)
    }
    enPrimerPlano()
    Log.i(TAG, "servicio activo")
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
  override fun onInterrupt() {}

  // notificación fija de baja prioridad: con ella HyperOS/MIUI no mata el servicio (si lo mata, la
  // accesibilidad sigue marcada en ajustes pero no graba nada). un fallo aquí nunca para el servicio
  private fun enPrimerPlano() {
    try {
      val nm = getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
        nm.createNotificationChannel(android.app.NotificationChannel(CANAL_FIJO, "Grabación de llamadas activa", android.app.NotificationManager.IMPORTANCE_MIN))
      val abrir = packageManager.getLaunchIntentForPackage(packageName)?.let {
        android.app.PendingIntent.getActivity(this, 7, it, android.app.PendingIntent.FLAG_IMMUTABLE)
      }
      val n = androidx.core.app.NotificationCompat.Builder(this, CANAL_FIJO)
        .setSmallIcon(android.R.drawable.ic_btn_speak_now)
        .setContentTitle("Teselia Equipo · grabación de llamadas y soporte remoto activos")
        .setOngoing(true)
        .setPriority(androidx.core.app.NotificationCompat.PRIORITY_MIN)
        .setContentIntent(abrir)
        .build()
      val tipo = if (Build.VERSION.SDK_INT >= 34) android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
      androidx.core.app.ServiceCompat.startForeground(this, ID_FIJO, n, tipo)
    } catch (e: Exception) {
      Log.w(TAG, "no se pudo poner en primer plano", e)
    }
  }

  override fun onDestroy() {
    try { androidx.core.app.ServiceCompat.stopForeground(this, androidx.core.app.ServiceCompat.STOP_FOREGROUND_REMOVE) } catch (_: Exception) {}
    control?.parar()
    control = null
    conexion?.parar()
    conexion = null
    parar()
    dejarDeEscuchar()
    if (instancia === this) instancia = null
    super.onDestroy()
  }

  private fun alCambiarEstado(estado: Int) {
    main.post {
      when (estado) {
        TelephonyManager.CALL_STATE_RINGING -> {
          if (sonandoDesde == 0L) sonandoDesde = System.currentTimeMillis()
        }
        TelephonyManager.CALL_STATE_OFFHOOK -> {
          if (descolgada) return@post
          descolgada = true
          conexion?.alDescolgar()
          if (armadaHasta > System.currentTimeMillis()) empezar(null)
          else if (conexion?.registraTodas() == true && conexion?.llamadaPendiente() == null) {
            direccionAuto = if (sonandoDesde > 0L) "entrante" else "saliente"
            inicioAuto = System.currentTimeMillis()
            empezar(java.io.File(cacheDir, "auto_${inicioAuto}.m4a"))
          }
        }
        TelephonyManager.CALL_STATE_IDLE -> {
          val auto = direccionAuto
          val archivo = archivoAuto
          parar()
          if (auto != null) {
            conexion?.alColgarAuto(auto, inicioAuto, System.currentTimeMillis(), archivo)
          } else if (sonandoDesde > 0L && !descolgada && conexion?.registraTodas() == true) {
            conexion?.alColgarAuto("perdida", sonandoDesde, System.currentTimeMillis(), null)
          }
          direccionAuto = null; archivoAuto = null; sonandoDesde = 0L; descolgada = false
          conexion?.alColgar()
        }
      }
    }
  }

  @Suppress("DEPRECATION")
  private fun escucharTelefono() {
    val tm = getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val cb = object : TelephonyCallback(), TelephonyCallback.CallStateListener {
          override fun onCallStateChanged(state: Int) = alCambiarEstado(state)
        }
        tm.registerTelephonyCallback(mainExecutor, cb)
        callback = cb
      } else {
        val l = object : PhoneStateListener() {
          override fun onCallStateChanged(state: Int, phoneNumber: String?) = alCambiarEstado(state)
        }
        tm.listen(l, PhoneStateListener.LISTEN_CALL_STATE)
        callback = l
      }
    } catch (e: SecurityException) {
      // sin READ_PHONE_STATE: la app lo pide al activar la grabación automática
      Log.w(TAG, "sin permiso de estado del teléfono", e)
    }
  }

  @Suppress("DEPRECATION")
  private fun dejarDeEscuchar() {
    val tm = getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
    val cb = callback ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && cb is TelephonyCallback) tm.unregisterTelephonyCallback(cb)
    else if (cb is PhoneStateListener) tm.listen(cb, PhoneStateListener.LISTEN_NONE)
    callback = null
  }

  private fun empezar(archivo: java.io.File?) {
    if (recorder != null) return
    armadaHasta = 0
    if (archivo != null) { empezarEnArchivo(archivo); return }
    val nombre = "Grabación de llamada_" + SimpleDateFormat("yyMMdd_HHmmss", Locale.US).format(Date()) + ".m4a"
    val valores = ContentValues().apply {
      put(MediaStore.Audio.Media.DISPLAY_NAME, nombre)
      put(MediaStore.Audio.Media.MIME_TYPE, "audio/mp4")
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        put(MediaStore.Audio.Media.RELATIVE_PATH, "Recordings/Call/")
        put(MediaStore.Audio.Media.IS_PENDING, 1)
      }
    }
    val coleccion = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
      MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
    else MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
    for (fuente in FUENTES) {
      try {
        val u = contentResolver.insert(coleccion, valores) ?: return
        val fd = contentResolver.openFileDescriptor(u, "rw") ?: return
        val r = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(this) else @Suppress("DEPRECATION") MediaRecorder()
        r.setAudioSource(fuente)
        r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
        r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
        r.setAudioSamplingRate(44100)
        r.setAudioEncodingBitRate(96000)
        r.setOutputFile(fd.fileDescriptor)
        try {
          r.prepare()
          r.start()
        } catch (e: Exception) {
          r.release(); fd.close(); contentResolver.delete(u, null, null)
          Log.w(TAG, "fuente $fuente no vale", e)
          continue
        }
        recorder = r; pfd = fd; uri = u
        ultimaFuente = fuente
        Log.i(TAG, "grabando con fuente $fuente → $nombre")
        return
      } catch (e: Exception) {
        Log.e(TAG, "no se pudo empezar a grabar", e)
        return
      }
    }
  }

  private fun empezarEnArchivo(archivo: java.io.File) {
    for (fuente in FUENTES) {
      val r = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) MediaRecorder(this) else @Suppress("DEPRECATION") MediaRecorder()
      try {
        r.setAudioSource(fuente)
        r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
        r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
        r.setAudioSamplingRate(44100)
        r.setAudioEncodingBitRate(96000)
        r.setOutputFile(archivo.absolutePath)
        r.prepare()
        r.start()
      } catch (e: Exception) {
        r.release(); archivo.delete()
        Log.w(TAG, "fuente $fuente no vale (auto)", e)
        continue
      }
      recorder = r; archivoAuto = archivo; ultimaFuente = fuente
      Log.i(TAG, "grabando llamada ${direccionAuto} con fuente $fuente")
      return
    }
  }

  private fun parar() {
    val r = recorder ?: return
    try { r.stop() } catch (e: Exception) { Log.w(TAG, "stop", e); ConexionDispositivo.anotarError("grabación: stop ${e.message}") }
    try {
      getSharedPreferences(ConexionDispositivo.PREFS, Context.MODE_PRIVATE).edit().putLong("ultimaGrabacionEn", System.currentTimeMillis()).apply()
    } catch (_: Exception) {}
    r.release()
    recorder = null
    try { pfd?.close() } catch (_: Exception) {}
    pfd = null
    if (archivoAuto != null) { Log.i(TAG, "grabación automática terminada"); return }
    val u = uri
    uri = null
    ultimaGrabacion = u
    if (u != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      contentResolver.update(u, ContentValues().apply { put(MediaStore.Audio.Media.IS_PENDING, 0) }, null, null)
    }
    Log.i(TAG, "grabación terminada")
  }

  companion object {
    private const val TAG = "TeseliaGrabadora"
    private const val CANAL_FIJO = "teselia_grabacion_fija"
    private const val ID_FIJO = 4711
    // VOICE_RECOGNITION es la que mejor coge las dos voces con accesibilidad; si el fabricante
    // la bloquea, se prueba la siguiente
    private val FUENTES = intArrayOf(
      MediaRecorder.AudioSource.VOICE_RECOGNITION,
      MediaRecorder.AudioSource.VOICE_COMMUNICATION,
      MediaRecorder.AudioSource.MIC,
    )
    @Volatile var instancia: GrabadoraLlamadasService? = null
    @Volatile var armadaHasta: Long = 0
    @Volatile var ultimaFuente: Int = -1
    @Volatile var ultimaGrabacion: android.net.Uri? = null

    // la siguiente llamada que descuelgue en los próximos 2 minutos se graba
    fun armar() { armadaHasta = System.currentTimeMillis() + 120_000 }
    fun desarmar() { armadaHasta = 0 }
  }
}
