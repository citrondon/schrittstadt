package de.schrittstadt;

import android.content.SharedPreferences;
import android.net.Network;
import java.io.IOException;
import java.io.OutputStream;
import java.net.Proxy;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import javax.net.ssl.*;

final class Sender {
    private final URL url;
    private final String token;
    private final SSLSocketFactory factory;
    String milestone = "";
    boolean vibrate, gestures;
    String world = "";
    double stride = 70;

    Sender(SharedPreferences prefs) throws GeneralSecurityException, IOException {
        String host = prefs.getString("host", "");
        String pin = prefs.getString("pin", "");
        token = prefs.getString("token", "");
        url = new URL("https://" + host + ":8732/sample");
        SSLContext tls = SSLContext.getInstance("TLS");
        tls.init(null, new TrustManager[]{new X509TrustManager() {
            public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0];
    }
    public void checkClientTrusted(X509Certificate[] c, String auth) throws CertificateException {
        throw new CertificateException();
    }
    public void checkServerTrusted(X509Certificate[] chain, String auth) throws CertificateException {
        if (chain == null || chain.length == 0)
            throw new CertificateException();
        chain[0].checkValidity();
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(chain[0].getEncoded());
            StringBuilder actual = new StringBuilder();
            for (byte b : digest) actual.append(String.format("%02x", b & 255));
            if (!pin.contentEquals(actual))
                throw new CertificateException("Anderer Empfänger");
        } catch (NoSuchAlgorithmException e) {
            throw new CertificateException(e);
        }
    }
}
}, null);
factory = tls.getSocketFactory();
}

boolean prepare(Network wifi) throws IOException {
    return post(wifi, "{}", new URL(url, "/ready")) == 204;
}
int send(Network wifi, String data) throws IOException {
    return post(wifi, data, url);
}
int archive(Network wifi, String data) throws IOException {
    return post(wifi, data, new URL(url, "/archive"));
}
private int post(Network wifi, String data, URL target) throws IOException {
    HttpsURLConnection connection = (HttpsURLConnection) wifi.openConnection(target, Proxy.NO_PROXY);
    if (target.getPath().equals("/sample"))
        connection.setRequestProperty("X-Session-Stride", Double.toString(Walk.stride));
    connection.setRequestProperty("X-Camera", Long.toString(Walk.gesture));
    connection.setSSLSocketFactory(factory);
    // Identity is the exact certificate installed by ADB, independent of DHCP.
    connection.setHostnameVerifier((host, session) -> host.equals(url.getHost()));
    connection.setInstanceFollowRedirects(false);
    connection.setConnectTimeout(2500);
    connection.setReadTimeout(2500);
    connection.setDoOutput(true);
    connection.setRequestMethod("POST");
    connection.setRequestProperty("Authorization", "Bearer " + token);
    connection.setRequestProperty("Content-Type", "application/json");
    byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
    connection.setFixedLengthStreamingMode(bytes.length);
    try {
        try (OutputStream out = connection.getOutputStream()) {
            out.write(bytes);
        }
        int status = connection.getResponseCode();
        if (status == 204) {
            String hint = connection.getHeaderField("X-World");
            if (hint != null)
                world = java.net.URLDecoder.decode(hint, "UTF-8");
            gestures = "1".equals(connection.getHeaderField("X-Gesture"));
            String cm = connection.getHeaderField("X-Stride");
            if (cm != null)
                try {
                    stride = Double.parseDouble(cm);
                } catch (NumberFormatException ignored) {
                }
            String marker = connection.getHeaderField("X-Milestone");
            milestone = marker == null ? "" : java.net.URLDecoder.decode(marker, "UTF-8");
            vibrate = "1".equals(connection.getHeaderField("X-Vibrate"));
        }
        return status;
    } finally {
        connection.disconnect();
    }
}
}
