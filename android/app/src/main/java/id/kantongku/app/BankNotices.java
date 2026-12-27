package id.kantongku.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;

@CapacitorPlugin(name = "BankNotices")
public class BankNotices extends Plugin {
    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(BankListener.STORE, Context.MODE_PRIVATE);
    }

    @PluginMethod public void settings(PluginCall call) {
        try {
            getContext().startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (Exception e) { call.reject("Buka akses notifikasi di pengaturan Android."); }
    }

    @PluginMethod public void configure(PluginCall call) {
        String source = call.getString("source", "");
        if (!source.isEmpty() && !source.equals("com.bca") && !source.equals("id.co.bri.brimo")) {
            call.reject("Sumber tidak dikenali.");
            return;
        }
        synchronized (BankListener.class) {
            prefs().edit().clear().putString(BankListener.SOURCE, source).apply();
        }
        call.resolve();
    }

    @PluginMethod public void list(PluginCall call) {
        synchronized (BankListener.class) {
            try {
                JSObject data = new JSObject();
                data.put("enabled", NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName()));
                data.put("source", prefs().getString(BankListener.SOURCE, ""));
                data.put("rows", BankListener.read(prefs()));
                data.put("failed", prefs().getBoolean("failed", false));
                call.resolve(data);
            } catch (Exception e) { call.reject("Antrean tidak dapat dibaca."); }
        }
    }

    @PluginMethod public void dismiss(PluginCall call) {
        synchronized (BankListener.class) {
            try {
                JSONArray items = BankListener.read(prefs());
                for (int i = items.length() - 1; i >= 0; i--) {
                    if (items.getJSONObject(i).getString("id").equals(call.getString("id"))) items.remove(i);
                }
                BankListener.write(prefs(), items);
                call.resolve();
            } catch (Exception e) { call.reject("Gagal memperbarui antrean."); }
        }
    }
}