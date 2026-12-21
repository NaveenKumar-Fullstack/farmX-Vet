package com.farmx.vet

import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

/** Plays the phone's own sounds for a new request and an incoming call, at the phone's volume. */
class RingModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private var tone: Ringtone? = null

  override fun getName() = "FarmxRing"

  @ReactMethod
  fun play(kind: String) {
    stop()
    val call = kind == "call"
    val uri =
        RingtoneManager.getDefaultUri(
            if (call) RingtoneManager.TYPE_RINGTONE else RingtoneManager.TYPE_NOTIFICATION)
    tone =
        RingtoneManager.getRingtone(context, uri)?.apply {
          if (call && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) isLooping = true
          play()
        }
  }

  @ReactMethod
  fun stop() {
    tone?.stop()
    tone = null
  }

  override fun invalidate() {
    stop()
    super.invalidate()
  }
}

class RingPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
      listOf(RingModule(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
      emptyList()
}
