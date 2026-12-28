package com.farmxlabs.vet;

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** The phone's own fingerprint or face check, for the app lock. */
@CapacitorPlugin(name = "VetBiometric")
public class VetBiometric extends Plugin {

    private static final int KIND = BiometricManager.Authenticators.BIOMETRIC_WEAK;

    @PluginMethod
    public void check(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ok", BiometricManager.from(getContext()).canAuthenticate(KIND) == BiometricManager.BIOMETRIC_SUCCESS);
        call.resolve(r);
    }

    @PluginMethod
    public void verify(PluginCall call) {
        getActivity().runOnUiThread(() -> ((MainActivity) getActivity()).afterSplash(() -> {
            BiometricPrompt prompt = new BiometricPrompt(getActivity(), ContextCompat.getMainExecutor(getContext()), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                    call.resolve();
                }

                @Override
                public void onAuthenticationError(int code, @NonNull CharSequence text) {
                    call.reject(text.toString(), String.valueOf(code));
                }
            });
            prompt.authenticate(new BiometricPrompt.PromptInfo.Builder()
                .setTitle(call.getString("title", "FarmX Vet"))
                .setSubtitle(call.getString("subtitle", ""))
                .setNegativeButtonText("Use PIN")
                .setAllowedAuthenticators(KIND)
                .build());
        }));
    }
}
