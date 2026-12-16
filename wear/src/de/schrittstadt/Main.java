package de.schrittstadt;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.net.*;
import android.os.*;
import android.view.*;
import java.util.Locale;
import java.util.concurrent.*;

public class Main extends Activity {
    private static final String MOTION = Manifest.permission.ACTIVITY_RECOGNITION;
    private static final String HEART = Build.VERSION.SDK_INT >= 36
                                            ? "android.permission.health.READ_HEART_RATE"
                                            : Manifest.permission.BODY_SENSORS;
    private final Handler timer = new Handler(Looper.getMainLooper());
    private final ExecutorService uploads = Executors.newSingleThreadExecutor();
    private volatile boolean busy;
    private boolean visible, tried, justFinished, wasActive;
    private int waiting;
    private long next, recapStart;
    private String warning = "";
    private Face face;
    private SharedPreferences history;
    private Buddy buddy;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        if (!Walk.active)
            Journal.recover(this);
        history = getSharedPreferences("history", 0);
        justFinished = history.contains("steps");
        buddy = new Buddy(this);
        face = new Face();
        setContentView(face);
    }
    private void begin() {
        if (checkSelfPermission(MOTION) != PackageManager.PERMISSION_GRANTED ||
            (!tried && checkSelfPermission(HEART) != PackageManager.PERMISSION_GRANTED)) {
            tried = true;
            requestPermissions(new String[] {MOTION, HEART}, 42);
            return;
        }
        warning = "";
        justFinished = false;
        startForegroundService(new Intent(this, Walk.class));
    }
    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != 42)
            return;
        if (checkSelfPermission(MOTION) == PackageManager.PERMISSION_GRANTED)
            begin();
        else
            warning = "Bewegung erlauben";
    }
    private void sync() {
        boolean configured = getSharedPreferences("receiver", 0).contains("pin");
        if (!configured || busy || waiting == 0 || Walk.active)
            return;
        busy = true;
        uploads.execute(() -> {
            try {
                ConnectivityManager cm = getSystemService(ConnectivityManager.class);
                for (Network net : cm.getAllNetworks()) {
                    NetworkCapabilities cap = cm.getNetworkCapabilities(net);
                    if (cap != null && cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                        Sender sender = new Sender(getSharedPreferences("receiver", 0));
                        if (Journal.upload(this, sender, net))
                            Walk.message = "Synchronisiert";
                        break;
                    }
                }
            } catch (Exception e) {
                Walk.message = "Offline · auf Uhr";
            } finally {
                busy = false;
            }
        });
    }
    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (!visible)
                return;
            long now = SystemClock.elapsedRealtime();
            if (wasActive && !Walk.active) {
                justFinished = true;
                recapStart = now;
                next = 0;
            }
            wasActive = Walk.active;
            if (now >= next && !Walk.active) {
                waiting = Journal.pending(Main.this).length;
                sync();
                next = now + 3500;
            }
            face.invalidate();
            timer.postDelayed(this, face.petView || Walk.active || now - recapStart < 2500 ? 150 : 900);
        }
    };
    @Override
    protected void onResume() {
        super.onResume();
        visible = true;
        next = 0;
        tick.run();
    }
    @Override
    protected void onPause() {
        visible = false;
        timer.removeCallbacks(tick);
        super.onPause();
    }
    @Override
    protected void onDestroy() {
        uploads.shutdownNow();
        super.onDestroy();
    }
    private class Face extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final int white = 0xfffff7dd, yellow = 0xffffcf55, aqua = 0xff87f4e3, navy = 0xff11132d;
        Face() {
            super(Main.this);
            setClickable(true);
            setContentDescription("Schrittstadt. Hamster oben antippen für Pflege, darunter Anzeige " +
                                  "wechseln, unten Training starten oder beenden.");
        }
        int panel = 0;
        boolean petView;
        private String reaction = "";
        private long until;
        private void petScreen(Canvas g, long now, float bounce) {
            text(g, buddy.name() + " · " + buddy.hearts() + " ♥", 30, 14, yellow);
            text(g,
                 now < until           ? reaction
                 : buddy.hunger() == 0 ? "Ein Kern wäre fein!"
                 : Walk.active         ? "Auf Entdeckung!"
                                       : "Kraul mich!",
                 47, 12, white);
            g.save();
            g.translate(96, 71 + bounce);
            rect(g, -17, -11, 34, 23, 0xfffc9942);
            rect(g, -15, -16, 9, 7, 0xfffca452);
            rect(g, 6, -16, 9, 7, 0xfffca452);
            rect(g, -12, 2, 24, 11, white);
            for (int k : new int[] {-1, 1}) {
                rect(g, k * 8 - 2, -5, 4, now < until ? 2 : 6, navy);
                rect(g, k * 11 - 3, 1, 6, 3, 0xffff8886);
                rect(g, k * 7 - 3, 11 + (Walk.active && !Walk.paused ? bounce * k : 0), 6, 4, yellow);
            }
            rect(g, -2, 1, 4, 3, 0xffbc4148);
            for (int k = 0; k < 5; k++)
                rect(g, -19 + k * 8, 19, 6, 3, k < buddy.hunger() ? aqua : 0xff484d70);
            g.restore();
            text(g, buddy.last() + " · " + buddy.finds() + " Funde", 107, 11, aqua);
            text(g, buddy.reef(), 120, 10, white);
            badge(g, 125, 124, "Füttern · " + buddy.snacks(), yellow, navy);
            text(g, "‹ Zurück", 168, 13, aqua);
        }
        private void text(Canvas g, String label, float y, float size, int color) {
            p.setTypeface(Typeface.DEFAULT_BOLD);
            p.setTextAlign(Paint.Align.CENTER);
            p.setColor(color);
            p.setTextSize(size);
            float max = y > 155 ? 105 : y < 42 ? 126 : 173;
            if (p.measureText(label) > max)
                p.setTextSize(size * max / p.measureText(label));
            g.drawText(label, 96, y, p);
        }
        private void rect(Canvas g, float x, float y, float w, float h, int color) {
            p.setColor(color);
            g.drawRect(x, y, x + w, y + h, p);
        }
        private void badge(Canvas g, float y, float width, String label, int bg, int color) {
            p.setColor(bg);
            g.drawRoundRect(96 - width / 2, y, 96 + width / 2, y + 26, 12, 12, p);
            text(g, label, y + 18, 13, color);
        }
        @Override
        protected void onDraw(Canvas g) {
            super.onDraw(g);
            g.drawColor(navy);
            g.scale(getWidth() / 192f, getHeight() / 192f);
            long now = SystemClock.elapsedRealtime();
            boolean active = Walk.active;
            float phase = (float)(now * .001 * (active && !Walk.paused ? 3 + Walk.speed : 1));
            int pulse = Walk.pulse();
            float bounce = Math.round(Math.sin(phase) * 2);
            g.save();
            if (petView) {
                petScreen(g, now, bounce);
                g.restore();
                return;
            }
            g.translate(96, 26 + bounce);
            rect(g, -11, -7, 22, 14, 0xfffc9942);
            rect(g, -9, -11, 5, 6, 0xfffca452);
            rect(g, 4, -11, 5, 6, 0xfffca452);
            rect(g, -8, 2, 16, 6, white);
            rect(g, -6, -3, 3, 4, navy);
            rect(g, 3, -3, 3, 4, navy);
            rect(g, -1, 1, 2, 2, 0xffbc4148);
            rect(g, -7, 7 + bounce, 4, 3, yellow);
            rect(g, 3, 7 - bounce, 4, 3, yellow);
            g.restore();
            if (!active)
                text(g, "‹  " + buddy.name() + "  ›", 42, 9, aqua);
            if (active) {
                float scale = 4 + (pulse > 0 ? (float)Math.sin(now * pulse * Math.PI / 30000) : 0);
                g.save();
                g.translate(119, 28);
                g.rotate(45);
                rect(g, -scale, -scale, scale * 2, scale * 2, aqua);
                g.restore();
                text(g, (pulse == 0 ? "–" : pulse) + " bpm   " + Walk.steps + " Schritte", 56, 13, white);
                text(g, format(Walk.elapsed) + "   " + (int)(Walk.stride * Walk.steps / 100) + " m", 78, 18,
                     yellow);
                String hint = Walk.world;
                if (panel == 3)
                    text(g, buddy.last() + " · noch " + (100 - Walk.steps % 100), 96, 12, aqua);
                else if (panel == 0 || hint.isEmpty())
                    text(g, String.format(Locale.GERMAN, "%.1f km/h", Walk.speed), 96, 13, aqua);
                else
                    text(g, hint.split(" · ")[Math.min(panel - 1, hint.split(" · ").length - 1)], 96, 12,
                         aqua);
                text(g, Walk.message.replace('\n', ' '), 110, 10, white);
                badge(g, 115, 98, Walk.paused ? "Weiter" : "Pause", 0xff353b64, aqua);
            } else {
                text(g, justFinished ? "Rundenrückblick" : "Schrittstadt", 55, 15, yellow);
                if (justFinished) {
                    float f = Math.max(0, Math.min(1, (now - recapStart) / 1400f));
                    text(g,
                         format(history.getLong("time", 0)) + "   " + (int)(f * history.getInt("meters", 0)) +
                             " m",
                         77, 16, white);
                    text(g, history.getInt("steps", 0) + " Schritte", 95, 13, aqua);
                } else {
                    text(g, "Hamster antippen", 80, 14, white);
                    text(g, "für Pflege & Funde", 98, 13, aqua);
                }
                text(g,
                     !warning.isEmpty()                                    ? warning
                     : waiting > 0                                         ? waiting + " auf Uhr · Sync"
                     : getSharedPreferences("receiver", 0).contains("pin") ? "Bereit · WLAN"
                                                                           : "Ohne PC starten",
                     119, 12, white);
                if (waiting > 0)
                    text(g, busy ? "Übertrage …" : "Zum Abgleich antippen", 134, 10, aqua);
            }
            badge(g, 144, 106, Walk.ending ? "Sichern …" : active ? "Beenden" : "Starten", yellow, navy);
        }
        private String format(long ms) {
            return String.format(Locale.GERMAN, "%02d:%02d", ms / 60000, ms / 1000 % 60);
        }
        @Override
        public boolean onTouchEvent(MotionEvent event) {
            if (event.getAction() == MotionEvent.ACTION_UP && !Walk.ending) {
                float y = event.getY() * 192 / getHeight();
                if (petView) {
                    if (y > 151)
                        petView = false;
                    else if (y >= 122 || (y >= 46 && y <= 95)) {
                        reaction = y >= 122 ? buddy.feed() : buddy.stroke();
                        until = SystemClock.elapsedRealtime() + 2100;
                    }
                } else if (y <= 44) {
                    petView = true;
                    until = 0;
                } else if (y >= 143 && y < 176) {
                    if (Walk.active)
                        startService(new Intent(Main.this, Walk.class).setAction("end"));
                    else
                        begin();
                } else if (Walk.active && y >= 113 && y < 143)
                    startService(new Intent(Main.this, Walk.class).setAction("pause"));
                else if (Walk.active)
                    panel = (panel + 1) % 4;
                else {
                    next = 0;
                    sync();
                }
                invalidate();
                performClick();
            }
            return true;
        }
        @Override
        public boolean performClick() {
            super.performClick();
            return true;
        }
    }
}
