package de.schrittstadt;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.*;
import android.os.*;
import android.view.View;
import android.widget.*;
import java.net.Inet4Address;
import java.util.Locale;
import java.util.concurrent.*;

public class Main extends Activity {
    private SharedPreferences prefs;
    private ConnectivityManager manager;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Handler ui = new Handler(Looper.getMainLooper());
    private TextView status, counter, address;
    private Button start, pause, stop, pair, upload;
    private EditText code;
    private boolean busy, foreground;
    private String missingPermission;
    private volatile long nextSync;
    private String notice = "";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("receiver", MODE_PRIVATE);
        manager = getSystemService(ConnectivityManager.class);
        setContentView(R.layout.live);
        status = findViewById(R.id.status);
        counter = findViewById(R.id.counter);
        address = findViewById(R.id.address);
        code = findViewById(R.id.code);
        pair = findViewById(R.id.pair);
        start = findViewById(R.id.start);
        pause = findViewById(R.id.pause);
        stop = findViewById(R.id.stop);
        upload = findViewById(R.id.upload);
        findViewById(R.id.settings).setOnClickListener(v -> startActivity(
            new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                       android.net.Uri.parse("package:" + getPackageName()))));
        if (!Walk.active) Journal.recover(this);
        findViewById(R.id.scan).setOnClickListener(v -> {
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED)
                scan();
            else requestPermissions(new String[]{Manifest.permission.CAMERA}, 3);
        });
        pair.setOnClickListener(v -> connect(false));
        upload.setOnClickListener(v -> connect(true));
        start.setOnClickListener(v -> {
            if (checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) != PackageManager.PERMISSION_GRANTED)
                requestPermissions(new String[]{Manifest.permission.ACTIVITY_RECOGNITION}, 2);
            else begin();
        });
        pause.setOnClickListener(v -> command("pause"));
        stop.setOnClickListener(v -> command("end"));
    }

    private void scan() {
        startActivityForResult(new Intent(this, Scan.class), 4);
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != 4) return;
        if (result == RESULT_OK && data != null) {
            code.setText(data.getStringExtra("code"));
            connect(false);
        } else notice = "Scan beendet. Du kannst den Code auch eintippen.";
    }

    private String sensorType() {
        android.hardware.SensorManager sensors = getSystemService(android.hardware.SensorManager.class);
        if (sensors.getDefaultSensor(android.hardware.Sensor.TYPE_STEP_DETECTOR) != null ||
            sensors.getDefaultSensor(android.hardware.Sensor.TYPE_STEP_COUNTER) != null) return "step";
        return sensors.getDefaultSensor(android.hardware.Sensor.TYPE_ACCELEROMETER) != null ? "motion" : "none";
    }

    private void begin() {
        if (busy || Walk.active || Walk.ending) return;
        busy = true;
        notice = "Schrittlänge wird abgeglichen …";
        render();
        Network network = wifi();
        worker.execute(() -> {
            try {
                if (network != null) {
                    Sender sender = new Sender(prefs);
                    if (sender.prepare(network) && sender.stride >= 20 && sender.stride <= 160)
                        prefs.edit().putFloat("stride", (float)sender.stride).commit();
                }
            } catch (java.io.IOException | java.security.GeneralSecurityException ignored) {
                // Older receivers and offline sessions keep the last calibration.
            }
            ui.post(() -> {
                busy = false;
                notice = "";
                if (!foreground || isFinishing() || isDestroyed() || Walk.active) return;
                nextSync = 0;
                try {
                    startForegroundService(new Intent(this, Walk.class));
                } catch (IllegalStateException | SecurityException unavailable) {
                    notice = "Start fehlgeschlagen. Prüfe körperliche Aktivität und tippe erneut auf Starten.";
                }
            });
        });
    }

    private void command(String action) {
        if (Walk.active && !Walk.ending) startService(new Intent(this, Walk.class).setAction(action));
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == 3) {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) scan();
            else {
                missingPermission = Manifest.permission.CAMERA;
                notice = "Kamera nicht erlaubt. Gib den Code ein oder erlaube die Kamera in den Einstellungen.";
            }
            return;
        }
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) begin();
        else {
            missingPermission = Manifest.permission.ACTIVITY_RECOGNITION;
            notice = "Für Schritte braucht die App die Berechtigung „Körperliche Aktivität“. Erlaube sie und tippe erneut auf Starten.";
        }
    }

    private Network wifi() {
        for (Network network : manager.getAllNetworks()) {
            NetworkCapabilities caps = manager.getNetworkCapabilities(network);
            if (caps != null && caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)) return network;
        }
        return null;
    }

    private String localAddress() {
        Network network = wifi();
        LinkProperties links = network == null ? null : manager.getLinkProperties(network);
        if (links != null) {
            for (LinkAddress link : links.getLinkAddresses())
                if (link.getAddress() instanceof Inet4Address && link.getAddress().isSiteLocalAddress())
                    return link.getAddress().getHostAddress();
        }
        return "Bitte mit dem WLAN des PCs verbinden";
    }

    private void connect(boolean retry) {
        if (busy || Walk.active) return;
        Network network = wifi();
        if (network == null) {
            nextSync = SystemClock.elapsedRealtime() + 8000;
            notice = "Bitte WLAN verbinden.";
            return;
        }
        String input = code.getText().toString();
        busy = true;
        nextSync = SystemClock.elapsedRealtime() + 8000;
        notice = retry ? "Übertrage Runde …" : "Verbinde mit PC …";
        render();
        worker.execute(() -> {
            String result;
            try {
                if (retry) {
                    Sender sender = new Sender(prefs);
                    boolean done = Journal.upload(this, sender, network);
                    result = done ? "Alle Runden gesichert." : "Warte auf Bestätigung vom PC …";
                    if (!done) nextSync = SystemClock.elapsedRealtime() + 2000;
                } else {
                    Pairing.pair(network, input, prefs, Journal.pending(this).length > 0, sensorType());
                    result = "Verbunden. Tippe auf Starten und gehe 20 Schritte mit dem Handy in der Hosentasche.";
                }
            } catch (SecurityException invalidCode) {
                result = "Code ungültig oder abgelaufen. Am PC „Neuer Code“ wählen und erneut scannen.";
            } catch (Journal.Damaged damaged) {
                result = "Eine Runde ist unvollständig und bleibt lokal. Andere Runden werden weiter abgeglichen.";
                nextSync = SystemClock.elapsedRealtime() + 30000;
            } catch (IllegalStateException pending) {
                result = "Zuerst offene Runden mit dem bisherigen PC abgleichen.";
            } catch (IllegalArgumentException invalid) {
                result = "Bitte den vollständigen Kopplungscode eingeben.";
            } catch (Exception error) {
                result = retry ? "Bitte Empfang am PC und WLAN prüfen."
                    : "Kopplung fehlgeschlagen. Prüfe Code, WLAN und TCP-Port 8732 am PC.";
            }
            String message = result;
            runOnUiThread(() -> {
                busy = false;
                notice = message;
                if (isDestroyed() || isFinishing()) return;
                if (!retry && message.startsWith("Verbunden.")) code.setText("");
                render();
            });
        });
    }

    private void render() {
        if (missingPermission != null && checkSelfPermission(missingPermission) == PackageManager.PERMISSION_GRANTED) {
            missingPermission = null;
            notice = "";
        }
        findViewById(R.id.settings).setVisibility(missingPermission == null ? View.GONE : View.VISIBLE);
        boolean active = Walk.active;
        boolean paired = prefs.contains("pin");
        int pending = Journal.pending(this).length;
        String host = prefs.getString("host", "");
        address.setText("Deine WLAN-Adresse · " + localAddress());
        String info = notice.isEmpty() ? Walk.message : notice;
        if (active) {
            info = Walk.message;
            if (!Walk.paused && Walk.steps == 0 && Walk.elapsed >= 15000)
                info += "\nNoch keine Schritte. Nimm das Handy in die Hosentasche und gehe 20 Schritte am Stück.";
        }
        else if (notice.isEmpty() && Walk.elapsed == 0)
            info = paired ? "Am PC Empfang aktivieren, dann starten." : "Erst mit deinem PC koppeln.";
        status.setText((paired ? "PC " + host + "\n" : "") + info);
        counter.setText(String.format(Locale.GERMANY, "%,d Schritte · %.0f m", Walk.steps, Walk.steps * Walk.stride / 100));
        start.setVisibility(active || !paired ? View.GONE : View.VISIBLE);
        start.setEnabled(!busy && !Walk.ending);
        pause.setVisibility(active ? View.VISIBLE : View.GONE);
        pause.setText(Walk.paused ? "Weiter" : "Pause");
        stop.setVisibility(active ? View.VISIBLE : View.GONE);
        stop.setEnabled(!Walk.ending);
        upload.setVisibility(!active && pending > 0 ? View.VISIBLE : View.GONE);
        upload.setText("Gespeicherte Runden abgleichen (" + pending + ")");
        upload.setEnabled(!busy && paired);
        findViewById(R.id.setup).setVisibility(active ? View.GONE : View.VISIBLE);
        findViewById(R.id.scan).setEnabled(!busy && !Walk.ending);
        pair.setEnabled(!busy);
        code.setEnabled(!busy);
    }

    private final Runnable tick = new Runnable() {
        public void run() {
            if (!busy && missingPermission == null && !Walk.active && prefs.contains("pin") && Journal.pending(Main.this).length > 0
                    && SystemClock.elapsedRealtime() >= nextSync) {
                connect(true);
            }
            render();
            ui.postDelayed(this, 1000);
        }
    };

    @Override protected void onResume() {
        super.onResume();
        foreground = true;
        tick.run();
    }

    @Override protected void onPause() {
        foreground = false;
        ui.removeCallbacks(tick);
        super.onPause();
    }

    @Override protected void onDestroy() {
        worker.shutdown();
        super.onDestroy();
    }
}
