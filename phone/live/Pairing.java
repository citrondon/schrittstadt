package de.schrittstadt;

import android.content.SharedPreferences;
import android.net.Network;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.*;

final class Pairing {
    private static final String ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    private static byte[] decode(String input) {
        String code = input.replaceAll("[-\\s]", "").toUpperCase(Locale.ROOT);
        if (code.length() != 20) throw new IllegalArgumentException();
        byte[] bytes = new byte[12];
        int bits = 0, buffer = 0, index = 0;
        for (char letter : code.toCharArray()) {
            int value = ALPHABET.indexOf(letter);
            if (value < 0) throw new IllegalArgumentException();
            buffer = (buffer << 5) | value;
            bits += 5;
            if (bits >= 8) {
                bits -= 8;
                bytes[index++] = (byte)(buffer >>> bits);
            }
        }
        if ((buffer & 15) != 0) throw new IllegalArgumentException();
        return bytes;
    }

    private static String hex(byte[] bytes) {
        StringBuilder text = new StringBuilder();
        for (byte b : bytes) text.append(String.format(Locale.ROOT, "%02x", b & 255));
        return text.toString();
    }

    private static String derive(byte[] key, String purpose, String pin) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return hex(mac.doFinal((purpose + pin).getBytes(StandardCharsets.US_ASCII)));
    }

    // The setup socket only exchanges proofs. Authenticate the peer with the
    // displayed code before storing its certificate for all training traffic.
    static void pair(Network wifi, String input, SharedPreferences prefs, boolean pending, String sensor)
            throws IOException, GeneralSecurityException {
        byte[] bytes = decode(input);
        InetAddress address = InetAddress.getByAddress(Arrays.copyOf(bytes, 4));
        if (!address.isSiteLocalAddress()) throw new IllegalArgumentException();
        byte[] key = Arrays.copyOfRange(bytes, 4, 12);
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(null, new TrustManager[]{new X509TrustManager() {
            public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
            public void checkClientTrusted(X509Certificate[] chain, String auth) throws CertificateException {
                throw new CertificateException();
            }
            public void checkServerTrusted(X509Certificate[] chain, String auth) throws CertificateException {
                if (chain == null || chain.length == 0) throw new CertificateException();
                chain[0].checkValidity();
            }
        }}, null);
        String host = address.getHostAddress();
        try (Socket plain = wifi.getSocketFactory().createSocket()) {
            plain.connect(new InetSocketAddress(address, 8732), 4500);
            try (SSLSocket secure = (SSLSocket)context.getSocketFactory().createSocket(plain, host, 8732, true)) {
                secure.setSoTimeout(4500);
                secure.startHandshake();
                byte[] cert = secure.getSession().getPeerCertificates()[0].getEncoded();
                String pin = hex(MessageDigest.getInstance("SHA-256").digest(cert));
                if (pending && !pin.equals(prefs.getString("pin", "")))
                    throw new IllegalStateException("Zuerst offene Runden mit dem bisherigen PC abgleichen.");
                String request = "POST /phone HTTP/1.0\r\nHost: " + host + "\r\nContent-Length: 0\r\nX-Sensor: " + sensor + "\r\nX-Proof: "
                    + derive(key, "phone", pin) + "\r\n\r\n";
                secure.getOutputStream().write(request.getBytes(StandardCharsets.US_ASCII));
                BufferedReader lines = new BufferedReader(new InputStreamReader(secure.getInputStream(), StandardCharsets.US_ASCII));
                String status = lines.readLine();
                if (status != null && status.contains(" 403 ")) throw new SecurityException("Code");
                if (status == null || !status.matches("HTTP/1[.]0 204 .*|HTTP/1[.]1 204 .*")) throw new IOException();
                String reply = "";
                float stride = 70;
                for (String line; (line = lines.readLine()) != null && !line.isEmpty();) {
                    if (line.startsWith("X-Proof: ")) reply = line.substring(9);
                    if (line.startsWith("X-Stride: ")) stride = Float.parseFloat(line.substring(10));
                }
                if (!derive(key, "server", pin).equals(reply)) throw new IOException();
                if (!prefs.edit().putString("host", host).putString("pin", pin)
                        .putString("token", derive(key, "token", pin)).putFloat("stride", stride).commit())
                    throw new IOException();
            }
        }
    }
}
