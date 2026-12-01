package expo.modules.teseliallamadas

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.telephony.PhoneStateListener
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import androidx.annotation.RequiresApi
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val EVENTO = "onEstadoLlamada"

class SinContextoException : CodedException("No hay contexto de Android para llamar")

class SinPermisoLlamarException : CodedException("Falta el permiso CALL_PHONE")

// llamada directa por la SIM (ACTION_CALL) y aviso de cuándo empieza y se cuelga (estado del teléfono)
class TeseliaLlamadasModule : Module() {
  private var escucha: Any? = null
  private var ultimoEstado = TelephonyManager.CALL_STATE_IDLE

  private val contexto: Context?
    get() = appContext.reactContext

  private fun tienePermiso(permiso: String): Boolean {
    val ctx = contexto ?: return false
    return ContextCompat.checkSelfPermission(ctx, permiso) == PackageManager.PERMISSION_GRANTED
  }

  private fun telefono(): TelephonyManager? =
    contexto?.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager

  private fun avisa(estado: Int) {
    if (estado == ultimoEstado) return
    ultimoEstado = estado
    val nombre = when (estado) {
      TelephonyManager.CALL_STATE_OFFHOOK -> "marcando"
      TelephonyManager.CALL_STATE_RINGING -> "entrante"
      else -> "colgada"
    }
    sendEvent(EVENTO, mapOf("estado" to nombre, "momento" to System.currentTimeMillis().toDouble()))
  }

  @RequiresApi(Build.VERSION_CODES.S)
  private fun escuchaModerna(tm: TelephonyManager, ctx: Context): Any {
    val callback = object : TelephonyCallback(), TelephonyCallback.CallStateListener {
      override fun onCallStateChanged(state: Int) {
        avisa(state)
      }
    }
    tm.registerTelephonyCallback(ctx.mainExecutor, callback)
    return callback
  }

  @Suppress("DEPRECATION")
  private fun escuchaAntigua(tm: TelephonyManager): Any {
    val listener = object : PhoneStateListener() {
      @Deprecated("Deprecated in Java")
      override fun onCallStateChanged(state: Int, phoneNumber: String?) {
        avisa(state)
      }
    }
    tm.listen(listener, PhoneStateListener.LISTEN_CALL_STATE)
    return listener
  }

  private fun para() {
    val tm = telefono()
    val actual = escucha
    escucha = null
    if (tm == null || actual == null) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && actual is TelephonyCallback) {
      tm.unregisterTelephonyCallback(actual)
    } else if (actual is PhoneStateListener) {
      @Suppress("DEPRECATION")
      tm.listen(actual, PhoneStateListener.LISTEN_NONE)
    }
  }

  override fun definition() = ModuleDefinition {
    Name("TeseliaLlamadas")

    Events(EVENTO)

    // true si se puede llamar sin pasar por el marcador (permiso concedido y hay telefonía)
    Function("puedeLlamarDirecto") {
      val ctx = contexto ?: return@Function false
      val hayTelefonia = ctx.packageManager.hasSystemFeature(PackageManager.FEATURE_TELEPHONY)
      hayTelefonia && tienePermiso(Manifest.permission.CALL_PHONE)
    }

    // true mientras haya una llamada sin colgar (se mira al volver a la app por si se perdió el aviso)
    Function("hayLlamadaEnCurso") {
      val tm = telefono() ?: return@Function false
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !tienePermiso(Manifest.permission.READ_PHONE_STATE)) {
        return@Function false
      }
      try {
        @Suppress("DEPRECATION")
        tm.callState != TelephonyManager.CALL_STATE_IDLE
      } catch (error: SecurityException) {
        false
      }
    }

    AsyncFunction("llamarDirecto") { numero: String, promesa: Promise ->
      val ctx = contexto
      if (ctx == null) {
        promesa.reject(SinContextoException())
        return@AsyncFunction
      }
      if (!tienePermiso(Manifest.permission.CALL_PHONE)) {
        promesa.reject(SinPermisoLlamarException())
        return@AsyncFunction
      }
      // primero por el sistema de llamadas (TelecomManager.placeCall): no abre ninguna pantalla,
      // así que también funciona con la app en segundo plano o el móvil bloqueado (llamar desde
      // el portátil). si falla, el ACTION_CALL de siempre.
      try {
        val telecom = ctx.getSystemService(android.content.Context.TELECOM_SERVICE) as android.telecom.TelecomManager
        telecom.placeCall(Uri.fromParts("tel", numero, null), android.os.Bundle())
        promesa.resolve(true)
        return@AsyncFunction
      } catch (error: Exception) {
        // sigue con el intent
      }
      val intent = Intent(Intent.ACTION_CALL, Uri.fromParts("tel", numero, null))
      val actividad = appContext.currentActivity
      try {
        if (actividad != null) {
          actividad.startActivity(intent)
        } else {
          intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          ctx.startActivity(intent)
        }
        promesa.resolve(true)
      } catch (error: Exception) {
        promesa.reject(CodedException(error.message ?: "No se ha podido llamar", error))
      }
    }.runOnQueue(Queues.MAIN)

    // empieza a escuchar el estado del teléfono; false si no hay permiso o telefonía
    AsyncFunction("empezarEscucha") {
      if (escucha != null) return@AsyncFunction true
      val ctx = contexto ?: return@AsyncFunction false
      val tm = telefono() ?: return@AsyncFunction false
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          // android 12+: TelephonyCallback exige READ_PHONE_STATE
          if (!tienePermiso(Manifest.permission.READ_PHONE_STATE)) return@AsyncFunction false
          ultimoEstado = TelephonyManager.CALL_STATE_IDLE
          escucha = escuchaModerna(tm, ctx)
        } else {
          ultimoEstado = TelephonyManager.CALL_STATE_IDLE
          escucha = escuchaAntigua(tm)
        }
        true
      } catch (error: SecurityException) {
        escucha = null
        false
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("pararEscucha") {
      para()
    }.runOnQueue(Queues.MAIN)

    OnDestroy {
      para()
    }
  }
}
