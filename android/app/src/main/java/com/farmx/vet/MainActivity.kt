package com.farmx.vet

import android.content.res.Configuration
import android.graphics.Color
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "FarmXVet"

  /**
   * Pass null to super so react-native-screens doesn't try to restore fragments after
   * process death (required by react-native-screens on Android).
   */
  override fun onCreate(savedInstanceState: Bundle?) {
    setTheme(R.style.AppTheme)
    super.onCreate(null)
    // Keep the brand orange behind the first JS frame (the JS splash paints the same colour),
    // then switch to the theme background used behind screens and keyboard transitions.
    window.decorView.setBackgroundColor(Color.parseColor("#FF3B0B"))
    window.decorView.postDelayed({ updateWindowBackground() }, SPLASH_BACKGROUND_MS)
  }

  private companion object {
    /** Longer than the JS splash's minimum (1.9 s) plus its exit, shorter than any real use. */
    const val SPLASH_BACKGROUND_MS = 3200L
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    updateWindowBackground()
  }

  private fun updateWindowBackground() {
    val isNight = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
    val bgColor = if (isNight) Color.parseColor("#121214") else Color.parseColor("#FAFAFA")
    window.decorView.setBackgroundColor(bgColor)
  }

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
