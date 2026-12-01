package expo.modules.teseliagrabaciones

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.Settings
import java.io.File

// actualizaciones del APK sin Play: la app baja la versión nueva en segundo plano (DownloadManager)
// y, cuando está, abre el instalador de Android con un toque. El JSON con la última versión lo sirve
// el servidor de actualizaciones (<EXPO_PUBLIC_UPDATES_URL>/android.json)
object Actualizador {
  private const val PREFS = "teselia_actualizacion"

  fun versionCode(ctx: Context): Long = runCatching {
    val pi = ctx.packageManager.getPackageInfo(ctx.packageName, 0)
    if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else @Suppress("DEPRECATION") pi.versionCode.toLong()
  }.getOrDefault(0L)

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun archivo(ctx: Context, vc: Int): File =
    File(ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "teselia-equipo-vc$vc.apk")

  // empieza a bajar la versión vc (si no se está bajando ya o no está bajada)
  fun descargar(ctx: Context, url: String, vc: Int): Boolean {
    if (vc <= versionCode(ctx)) return false
    val p = prefs(ctx)
    if (p.getInt("vc", 0) == vc && estado(ctx).let { it == "descargando" || it.startsWith("lista") }) return true
    val dm = ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
    val f = archivo(ctx, vc)
    if (f.exists()) f.delete()
    val req = DownloadManager.Request(Uri.parse(url))
      .setTitle("Actualización de Teselia Equipo")
      .setDescription("Versión $vc")
      .setMimeType("application/vnd.android.package-archive")
      .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
      .setDestinationUri(Uri.fromFile(f))
    val id = dm.enqueue(req)
    p.edit().putLong("id", id).putInt("vc", vc).apply()
    return true
  }

  // "ninguna" | "descargando" | "lista:<vc>" | "error"
  fun estado(ctx: Context): String {
    val p = prefs(ctx)
    val id = p.getLong("id", -1L)
    val vc = p.getInt("vc", 0)
    if (id < 0 || vc <= versionCode(ctx)) return "ninguna"
    val dm = ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
    dm.query(DownloadManager.Query().setFilterById(id))?.use { c ->
      if (!c.moveToFirst()) return "ninguna"
      return when (c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))) {
        DownloadManager.STATUS_SUCCESSFUL -> "lista:$vc"
        DownloadManager.STATUS_FAILED -> "error"
        else -> "descargando"
      }
    }
    return "ninguna"
  }

  // abre el instalador; si Android aún no deja instalar apps de Teselia Equipo, abre ese permiso
  fun instalar(ctx: Context): Boolean {
    val p = prefs(ctx)
    val id = p.getLong("id", -1L)
    if (id < 0 || !estado(ctx).startsWith("lista")) return false
    if (Build.VERSION.SDK_INT >= 26 && !ctx.packageManager.canRequestPackageInstalls()) {
      ctx.startActivity(
        Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${ctx.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
      return false
    }
    val dm = ctx.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
    val uri = dm.getUriForDownloadedFile(id) ?: return false
    ctx.startActivity(
      Intent(Intent.ACTION_VIEW)
        .setDataAndType(uri, "application/vnd.android.package-archive")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK),
    )
    return true
  }
}
