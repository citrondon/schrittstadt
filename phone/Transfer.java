package de.schrittstadt.health;

import java.util.Locale;

final class Transfer {
    // Seconds since 2020, elapsed seconds and whole meters. One check digit catches typos.
    static String encode(long start, long seconds, long meters) {
        long packed = ((start - 1577836800L) * 86401 + seconds) * 200001 + meters;
        String digits = Long.toString(packed, 36).toUpperCase(Locale.ROOT);
        int check = 0;
        for (char c : digits.toCharArray()) check = (check * 17 + Character.digit(c, 36)) % 37;
        return digits.replaceAll("(.{4})(?=.)", "$1-") + "-" + "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*".charAt(check);
    }
}
