package id.kantongku.app;

import android.app.Notification;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;
import org.json.JSONObject;

public class BankListener extends NotificationListenerService {
    static final String STORE = "bank-notices";
    static final String SOURCE = "source";
    static final String QUEUE = "queue";
    private static final String KEY = "kantongku-notices";

    private static SecretKey key() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(KEY)) return (SecretKey) store.getKey(KEY, null);
        KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    static JSONArray read(SharedPreferences prefs) throws Exception {
        String record = prefs.getString(QUEUE, null);
        if (record == null) return new JSONArray();
        byte[] bytes = Base64.decode(record, Base64.NO_WRAP);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, bytes, 0, 12));
        return new JSONArray(new String(cipher.doFinal(bytes, 12, bytes.length - 12), StandardCharsets.UTF_8));
    }

    static void write(SharedPreferences prefs, JSONArray queue) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key());
        byte[] data = cipher.doFinal(queue.toString().getBytes(StandardCharsets.UTF_8));
        byte[] bytes = Arrays.copyOf(cipher.getIV(), 12 + data.length);
        System.arraycopy(data, 0, bytes, 12, data.length);
        prefs.edit().putString(QUEUE, Base64.encodeToString(bytes, Base64.NO_WRAP)).apply();
    }

    @Override public void onNotificationPosted(StatusBarNotification event) {
        SharedPreferences prefs = getSharedPreferences(STORE, MODE_PRIVATE);
        String source = event.getPackageName();
        if (!source.equals(prefs.getString(SOURCE, ""))) return;
        Notification n = event.getNotification();
        if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0 || n.extras == null) return;
        CharSequence body = n.extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if (body == null) body = n.extras.getCharSequence(Notification.EXTRA_TEXT, "");
        PaymentNotice notice = PaymentNotice.parse(n.extras.getCharSequence(Notification.EXTRA_TITLE, "") + " " + body);
        if (notice == null) return;
        synchronized (BankListener.class) {
            if (!source.equals(prefs.getString(SOURCE, ""))) return;
            try {
                JSONArray queue = read(prefs);
                String id = source + ":" + event.getId() + ":" + event.getPostTime();
                for (int i = 0; i < queue.length(); i++) if (queue.getJSONObject(i).getString("id").equals(id)) return;
                if (queue.length() >= 100) queue.remove(0);
                queue.put(new JSONObject().put("id", id).put("time", event.getPostTime())
                    .put("type", notice.type).put("amount", notice.amount));
                write(prefs, queue);
            } catch (Exception error) {
                prefs.edit().putBoolean("failed", true).apply();
            }
        }
    }
}