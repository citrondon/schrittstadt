package de.schrittstadt;

import android.content.Context;
import android.net.Network;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import org.json.*;

// Each line is a checkpoint. Only a browser-confirmed upload can unlink a closed session.
final class Journal {
    static final class Damaged extends IOException {}
    private final File path;
    private final FileOutputStream out;
    private int count;
    private final Context app;
    private final double stride;
    private long started;
    private static File dir(Context c) {
        File f = new File(c.getFilesDir(), "sessions");
        f.mkdirs();
        return f;
    }
    Journal(Context c, String id, double stride) throws IOException {
        app = c;
        this.stride = stride;
        started = System.currentTimeMillis();
        path = new File(dir(c), started + "-" + id + ".part");
        out = new FileOutputStream(path);
        write("[" + started + ",\"" + id + "\"," + stride + "]");
    }
    private void write(String line) throws IOException {
        out.write((line + "\n").getBytes(StandardCharsets.UTF_8));
        if (count++ % 10 == 0)
            out.getFD().sync();
    }
    void append(long elapsed, int steps, int bpm, boolean paused) throws IOException {
        write("[" + elapsed + "," + steps + "," + bpm + "," + paused + "]");
    }
    void finish(long ms, int steps, int pulse) throws IOException {
        out.getFD().sync();
        out.close();
        app.getSharedPreferences("history", 0)
            .edit()
            .putInt("steps", steps)
            .putLong("time", ms)
            .putInt("meters", (int) (steps * stride / 100))
            .putInt("bpm", pulse)
            .apply();
        seal(path);
    }
    private static void seal(File f) throws IOException {
        if (!f.renameTo(new File(f.getParent(), f.getName().replace(".part", ".walk"))))
            throw new IOException("Speicherung");
    }
    static void recover(Context c) {
        File[] files = dir(c).listFiles(f -> f.getName().endsWith(".part"));
        if (files != null)
            for (File f : files) try {
                    seal(f);
                } catch (IOException ignored) {
                }
    }
    static File[] pending(Context c) {
        File[] files = dir(c).listFiles(f -> f.getName().endsWith(".walk"));
        if (files == null)
            return new File[0];
        Arrays.sort(files);
        return files;
    }
    static String read(File f) throws IOException, JSONException {
        try (BufferedReader reader =
                 new BufferedReader(new InputStreamReader(new FileInputStream(f), StandardCharsets.UTF_8))) {
            JSONArray header = new JSONArray(reader.readLine());
            JSONArray samples = new JSONArray();
            String line;
            while ((line = reader.readLine()) != null) {
                try {
                    JSONArray point = new JSONArray(line);
                    if (point.length() == 4)
                        samples.put(point);
                } catch (JSONException broken) {
                    if (reader.ready())
                        throw broken;
                }
            }
            if (samples.length() == 0)
                throw new Damaged();
            return new JSONObject()
                .put("id", header.getString(1))
                .put("date", header.getLong(0))
                .put("stride", header.getDouble(2))
                .put("points", samples)
                .toString();
        }
    }
    static synchronized boolean upload(Context c, Sender sender, Network wifi) throws IOException {
        return upload(c, sender, wifi, null);
    }
    static synchronized boolean upload(Context c, Sender sender, Network wifi, String priority)
        throws IOException {
        if (wifi == null)
            return false;
        File[] queue = pending(c);
        if (priority != null)
            for (int i = 1; i < queue.length; i++)
                if (queue[i].getName().endsWith("-" + priority + ".walk")) {
                    File first = queue[0];
                    queue[0] = queue[i];
                    queue[i] = first;
                }
        boolean damaged = false;
        for (File f : queue) {
            String payload;
            try {
                payload = read(f);
            } catch (JSONException | NullPointerException | IOException e) {
                damaged = true;
                continue;
            }
            int status = sender.archive(wifi, payload);
            if (status == 400 || status == 413) {
                damaged = true;
                continue;
            }
            if (status != 204 || !f.delete()) return false;
        }
        if (damaged) throw new Damaged();
        return true;
    }
}
