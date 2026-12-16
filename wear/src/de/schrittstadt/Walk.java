package de.schrittstadt;

import android.app.*;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.net.*;
import android.os.*;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.UUID;
import java.util.concurrent.*;

public class Walk extends Service implements SensorEventListener {
    static volatile boolean active, ending, paused;
    static volatile long gesture, elapsed;
    static volatile double stride = 70;
    static volatile float speed;
    static volatile String world = "";
    private Journal journal;
    private long lastMove, prevAt, turn;
    private int prevSteps;
    private Buddy buddy;
    private boolean listeningGyro;
    private boolean watch;
    private long retryAt;
    private String previousGoal = "";
    private long showUntil;
    static volatile int steps;
    static volatile String message = "Am PC Uhr aktivieren,\ndann hier starten";
    private static volatile int bpm;
    private static volatile long lastBeat;
    private final String id = UUID.randomUUID().toString().replace("-", "");
    private final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
    private final Handler ui = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock wakeLock;
    private SensorManager sensors;
    private Sender sender;
    private long started;
    private int baseline = -1;
    private long lastPeak;
    private boolean armed = true;
    private volatile Network wifi;
    private ConnectivityManager manager;
    private final ConnectivityManager.NetworkCallback networks = new ConnectivityManager.NetworkCallback() {
        public void onAvailable(Network network) {
            wifi = network;
        }
        public void onLost(Network network) {
            if (network.equals(wifi))
                wifi = null;
        }
    };

    static int pulse() {
        return SystemClock.elapsedRealtime() - lastBeat < 12000 ? bpm : 0;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if ("pause".equals(intent.getAction()) && active && !ending) {
            paused = !paused;
            if (paused)
                speed = 0;
            return START_NOT_STICKY;
        }
        if ("end".equals(intent.getAction())) {
            if (active && !ending) {
                ending = true;
                sensors.unregisterListener(this);
                worker.execute(() -> {
                    elapsed = SystemClock.elapsedRealtime() - started;
                    try {
                        journal.append(elapsed, steps, pulse(), paused);
                        buddy.advance(id, steps);
                        journal.finish(elapsed, steps, pulse());
                        message = "Lokal gesichert";
                    } catch (IOException error) {
                        message = "Lokalen Speicher prüfen";
                    }
                    try {
                        if (sender != null && wifi != null && Journal.upload(this, sender, wifi, id))
                            message = "Synchronisiert";
                    } catch (IOException offline) {
                        message = "Offline · lokal";
                    }
                    ui.post(this::stopSelf);
                });
            } else if (!active)
                stopSelf();
            return START_NOT_STICKY;
        }
        if (active)
            return START_NOT_STICKY;
        NotificationManager notifications = getSystemService(NotificationManager.class);
        notifications.createNotificationChannel(
            new NotificationChannel("walk", "Training", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open =
            PendingIntent.getActivity(this, 0, new Intent(this, Main.class), PendingIntent.FLAG_IMMUTABLE);
        startForeground(1, new Notification.Builder(this, "walk")
                               .setContentTitle("Schrittstadt")
                               .setContentText("Training läuft · Zum Beenden öffnen")
                               .setContentIntent(open)
                               .setSmallIcon(R.drawable.icon)
                               .setOngoing(true)
                               .build());
        watch = getPackageManager().hasSystemFeature(PackageManager.FEATURE_WATCH);
        buddy = new Buddy(this);
        started = SystemClock.elapsedRealtime();
        paused = false;
        steps = bpm = 0;
        elapsed = gesture = 0;
        speed = 0;
        world = "";
        stride = getSharedPreferences("receiver", 0).getFloat("stride", 70);
        lastBeat = 0;
        try {
            if (getSharedPreferences("receiver", 0).contains("pin"))
                sender = new Sender(getSharedPreferences("receiver", MODE_PRIVATE));
            sensors = getSystemService(SensorManager.class);
            if (!listen(Sensor.TYPE_STEP_DETECTOR) && !listen(Sensor.TYPE_STEP_COUNTER) &&
                !listen(Sensor.TYPE_ACCELEROMETER)) {
                message = "Schrittsensor fehlt";
                stopSelf();
                return START_NOT_STICKY;
            }
            try {
                if (watch) listen(Sensor.TYPE_HEART_RATE);
            } catch (SecurityException ignored) {
            }
            Journal.recover(this);
            journal = new Journal(this, id, stride);
            journal.append(0, 0, 0, false);
            manager = getSystemService(ConnectivityManager.class);
            manager.requestNetwork(
                new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(),
                networks);
            wakeLock = getSystemService(PowerManager.class)
                           .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Schrittstadt:Training");
            wakeLock.acquire(6 * 3600000L);
            active = true;
            message = "WLAN verbinden …";
            worker.scheduleWithFixedDelay(() -> {
                if (ending)
                    return;
                elapsed = SystemClock.elapsedRealtime() - started;
                int now = steps;
                if (now > prevSteps)
                    lastMove = elapsed;
                if (elapsed > prevAt + 3500) {
                    speed = (float)((now - prevSteps) * stride * 36 / (elapsed - prevAt));
                    prevAt = elapsed;
                    prevSteps = now;
                }
                if (paused || elapsed - lastMove > 4000)
                    speed = 0;
                try {
                    journal.append(elapsed, now, pulse(), paused);
                    buddy.advance(id, now);
                } catch (IOException e) {
                    message = "Speicher prüfen!";
                    return;
                }
                if (sender == null || wifi == null) {
                    message = "Offline · lokal";
                    return;
                }
                if (elapsed >= retryAt && !send(sample(false)))
                    retryAt = elapsed + 8000;
            }, 0, 1300, TimeUnit.MILLISECONDS);
        } catch (IOException | GeneralSecurityException | SecurityException error) {
            message = "Berechtigungen und\nEinrichtung prüfen";
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private boolean listen(int type) {
        Sensor sensor = sensors.getDefaultSensor(type);
        int delay = type == Sensor.TYPE_ACCELEROMETER ? 40000 : SensorManager.SENSOR_DELAY_NORMAL;
        return sensor != null && sensors.registerListener(this, sensor, delay, 0);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (ending || !active)
            return;
        if (event.sensor.getType() == Sensor.TYPE_GYROSCOPE) {
            long now = SystemClock.elapsedRealtime();
            if (!paused && sender != null && sender.gestures && event.values[1] > 5 && now - turn > 3500) {
                gesture++;
                turn = now;
            }
            return;
        }
        int value = Math.round(event.values[0]);
        if (paused && event.sensor.getType() != Sensor.TYPE_HEART_RATE) {
            if (event.sensor.getType() == Sensor.TYPE_STEP_COUNTER)
                baseline = value - steps;
            return;
        }
        switch (event.sensor.getType()) {
        case Sensor.TYPE_HEART_RATE:
            if (value > 0 && value <= 300 && event.accuracy > 0) {
                bpm = value;
                lastBeat = SystemClock.elapsedRealtime();
            } else
                bpm = 0;
            break;
        case Sensor.TYPE_STEP_DETECTOR:
            if (event.timestamp >= started * 1000000L)
                steps++;
            break;
        case Sensor.TYPE_STEP_COUNTER:
            if (baseline < 0)
                baseline = value;
            steps = Math.max(steps, value - baseline);
            break;
        case Sensor.TYPE_ACCELEROMETER:
            // Fallback for devices with neither of Android's step sensors.
            float[] a = event.values;
            double magnitude = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
            if (magnitude < 10)
                armed = true;
            if (armed && magnitude > 11.6 && event.timestamp - lastPeak > 330000000L) {
                steps++;
                lastPeak = event.timestamp;
                armed = false;
            }
            break;
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        if (sensor.getType() == Sensor.TYPE_HEART_RATE && accuracy <= 0)
            bpm = 0;
    }

    private String sample(boolean stopped) {
        long elapsed = SystemClock.elapsedRealtime() - started;
        return "{\"id\":\"" + id + "\",\"elapsed\":" + elapsed + ",\"steps\":" + steps +
            ",\"bpm\":" + pulse() + ",\"paused\":" + paused + ",\"stopped\":" + stopped + "}";
    }

    private boolean send(String data) {
        Network network = wifi;
        if (network == null) {
            message = "WLAN einschalten";
            return false;
        }
        try {
            int code = sender.send(network, data);
            if (code == 204) {
                if (watch && !listeningGyro && sender.gestures)
                    listeningGyro = listen(Sensor.TYPE_GYROSCOPE);
                world = sender.world;
                String[] parts = world.split(" · ");
                if (parts.length >= 3)
                    buddy.rename(parts[parts.length - 1]);
                if (sender.stride != stride)
                    getSharedPreferences("receiver", 0)
                        .edit()
                        .putFloat("stride", (float)sender.stride)
                        .apply();
                if (!sender.milestone.isEmpty() && !sender.milestone.equals(previousGoal)) {
                    previousGoal = sender.milestone;
                    showUntil = SystemClock.elapsedRealtime() + 5500;
                    if (sender.vibrate)
                        getSystemService(Vibrator.class)
                            .vibrate(VibrationEffect.createOneShot(180, VibrationEffect.DEFAULT_AMPLITUDE));
                }
                message = SystemClock.elapsedRealtime() < showUntil ? previousGoal + " erreicht!"
                          : paused                                  ? "Pause"
                                                                    : "Live · Schrittstadt";
                return true;
            }
            message = code == 409 ? "Alte Runde am PC" : "Offline · lokal";
        } catch (IOException e) {
            message = "Offline · lokal";
        }
        return false;
    }

    @Override
    public void onDestroy() {
        active = ending = paused = false;
        if (sensors != null)
            sensors.unregisterListener(this);
        if (manager != null) {
            try {
                manager.unregisterNetworkCallback(networks);
            } catch (IllegalArgumentException ignored) { /* request failed before registration */
            }
        }
        if (wakeLock != null && wakeLock.isHeld())
            wakeLock.release();
        worker.shutdownNow();
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
