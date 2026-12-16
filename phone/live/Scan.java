package de.schrittstadt;

import android.app.Activity;
import android.content.Intent;
import android.hardware.Camera;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// Decode one preview at a time. Frames never leave this activity.
@SuppressWarnings("deprecation")
public final class Scan extends Activity implements SurfaceHolder.Callback {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private Camera camera;
    private SurfaceHolder surface;
    private boolean resumed;
    private TextView hint;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        hint = new TextView(this);
        hint.setPadding(32, 36, 32, 36);
        hint.setTextSize(18);
        hint.setText("Halte den Kopplungscode vom PC vollständig ins Bild.");
        layout.addView(hint);
        SurfaceView preview = new SurfaceView(this);
        preview.getHolder().addCallback(this);
        layout.addView(preview, new LinearLayout.LayoutParams(-1, 0, 1));
        Button cancel = new Button(this);
        cancel.setText("Zurück zur Codeeingabe");
        cancel.setOnClickListener(v -> finish());
        layout.addView(cancel);
        setContentView(layout);
    }

    private void open() {
        if (!resumed || surface == null || camera != null) return;
        try {
            camera = Camera.open();
            camera.setErrorCallback((error, source) -> {
                if (source == camera) unavailable();
            });
            Camera.Parameters params = camera.getParameters();
            if (params.getSupportedFocusModes().contains(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE))
                params.setFocusMode(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE);
            Camera.Size choice = null;
            for (Camera.Size s : params.getSupportedPreviewSizes())
                if (s.width <= 1280 && (choice == null || choice.width < s.width)) choice = s;
            if (choice != null) params.setPreviewSize(choice.width, choice.height);
            camera.setParameters(params);
            camera.setDisplayOrientation(90);
            camera.setPreviewDisplay(surface);
            camera.startPreview();
            frame();
        } catch (Exception error) {
            unavailable();
        }
    }

    private void unavailable() {
        release();
        hint.setText("Kamera nicht verfügbar. Öffne den Scanner erneut oder tippe den Code vom PC ein.");
    }

    private void frame() {
        try {
            requestFrame();
        } catch (RuntimeException error) {
            unavailable();
        }
    }

    private void requestFrame() {
        camera.setOneShotPreviewCallback((data, source) -> {
            if (source != camera || worker.isShutdown()) return;
            if (data == null) { unavailable(); return; }
            Camera.Size size;
            try { size = source.getParameters().getPreviewSize(); }
            catch (RuntimeException failure) { unavailable(); return; }
            worker.execute(() -> {
                String value = "";
                try {
                    LuminanceSource image = new PlanarYUVLuminanceSource(data, size.width, size.height,
                            0, 0, size.width, size.height, false);
                    value = new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(image))).getText();
                } catch (ReaderException | RuntimeException ignored) {}
                String result = value;
                runOnUiThread(() -> {
                    if (source != camera || isFinishing()) return;
                    if (result.matches("SS1:[A-Z2-7]{20}")) {
                        setResult(RESULT_OK, new Intent().putExtra("code", result.substring(4)));
                        finish();
                    } else {
                        if (!result.isEmpty()) hint.setText("Wähle am PC „Kopplungscode anzeigen“ und scanne den zweiten QR-Code.");
                        hint.postDelayed(() -> { if (source == camera && !isFinishing()) frame(); }, 140);
                    }
                });
            });
        });
    }

    private void release() {
        if (camera != null) {
            Camera previous = camera;
            camera = null;
            previous.release();
        }
    }
    public void surfaceCreated(SurfaceHolder holder) { surface = holder; open(); }
    public void surfaceChanged(SurfaceHolder holder, int format, int width, int height) {}
    public void surfaceDestroyed(SurfaceHolder holder) { surface = null; release(); }
    @Override protected void onResume() { super.onResume(); resumed = true; open(); }
    @Override protected void onPause() { resumed = false; release(); super.onPause(); }
    @Override protected void onDestroy() { worker.shutdown(); super.onDestroy(); }
}
