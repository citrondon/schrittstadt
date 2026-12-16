package de.schrittstadt;

import android.content.Context;
import android.content.SharedPreferences;

// The desktop derives the exact same finds from the signed-in walk's ID and cumulative step count.
final class Buddy {
    static final String[] ITEMS = {"Bernstein", "Sternkern", "Fossil", "Mondglas"};
    private final SharedPreferences pet;
    Buddy(Context context) {
        pet = context.getSharedPreferences("buddy", Context.MODE_PRIVATE);
    }
    static String prize(String id, int n) {
        int base = Integer.parseInt(id.substring(0, 6), 16);
        if (n % 5 == 0)
            return "Sternriff " + (1 + (base + n / 5) % 999983);
        return ITEMS[(base + n) % 4];
    }
    void advance(String id, int steps) {
        int last = id.equals(pet.getString("id", "")) ? pet.getInt("steps", 0) : 0;
        if (last >= steps)
            return;
        int n = steps / 100, found = n - last / 100;
        SharedPreferences.Editor e =
            pet.edit().putString("id", id).putInt("steps", steps).putLong("total", total() + steps - last);
        if (found > 0) {
            String item = prize(id, n);
            e.putString("last", item).putInt("snacks", snacks() + found).putInt("finds", finds() + found);
            if (n / 5 > last / 500)
                e.putString("reef", prize(id, n / 5 * 5));
        }
        e.apply();
    }
    String name() {
        return pet.getString("name", "Fips");
    }
    void rename(String name) {
        if (!name.isEmpty() && !name.equals(name()))
            pet.edit().putString("name", name).apply();
    }
    int snacks() {
        return pet.getInt("snacks", 3);
    }
    int finds() {
        return pet.getInt("finds", 0);
    }
    long total() {
        return pet.getLong("total", 0);
    }
    String last() {
        return pet.getString("last", "100 Schritte pro Fund");
    }
    String reef() {
        return pet.getString("reef", "500 Schritte pro Insel");
    }
    int hunger() {
        long hours = Math.max(0, System.currentTimeMillis() - pet.getLong("meal", 0)) / 3600000;
        return Math.max(0, 5 - (int)Math.min(5, hours / 3) - (int)((total() - pet.getLong("fed", 0)) / 600));
    }
    int hearts() {
        return pet.getInt("hearts", 0);
    }
    String feed() {
        if (snacks() == 0)
            return "Kerne erlaufen!";
        if (hunger() == 5)
            return "Ich bin satt!";
        pet.edit()
            .putInt("snacks", snacks() - 1)
            .putLong("meal", System.currentTimeMillis())
            .putLong("fed", total())
            .putInt("hearts", hearts() + 2)
            .apply();
        return "Knusper! +2 Herzen";
    }
    String stroke() {
        long now = System.currentTimeMillis();
        if (now - pet.getLong("pat", 0) < 30000)
            return "Noch mal kraulen!";
        pet.edit().putLong("pat", now).putInt("hearts", hearts() + 1).apply();
        return "Flauschig! +1 Herz";
    }
}
