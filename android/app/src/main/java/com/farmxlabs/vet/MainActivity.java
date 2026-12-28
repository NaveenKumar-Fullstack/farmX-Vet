package com.farmxlabs.vet;

import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private SplashView splash;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen system = SplashScreen.installSplashScreen(this);
        registerPlugin(VetBiometric.class);
        registerPlugin(VetSplash.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        SplashView view = splash = new SplashView(this);
        ((ViewGroup) getWindow().getDecorView()).addView(view, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        system.setOnExitAnimationListener((shown) -> {
            shown.remove();
            view.play();
        });
        view.postDelayed(view::play, 1200); // Android does not always report the end of its splash
    }

    void pageReady() {
        // first let the web view draw the page once: that first frame is slow and would make the fade jump
        bridge.getWebView().postVisualStateCallback(1, new WebView.VisualStateCallback() {
            @Override
            public void onComplete(long id) {
                splash.postDelayed(splash::ready, 150);
            }
        });
    }

    /** Runs now, or once the opening screen has left. */
    void afterSplash(Runnable task) {
        if (splash != null && splash.isAttachedToWindow()) splash.then(task);
        else task.run();
    }
}
