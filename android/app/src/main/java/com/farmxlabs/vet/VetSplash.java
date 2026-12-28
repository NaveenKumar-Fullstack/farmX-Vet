package com.farmxlabs.vet;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the page say that it can be shown. */
@CapacitorPlugin(name = "VetSplash")
public class VetSplash extends Plugin {

    @PluginMethod
    public void ready(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            ((MainActivity) getActivity()).pageReady();
            call.resolve();
        });
    }
}
