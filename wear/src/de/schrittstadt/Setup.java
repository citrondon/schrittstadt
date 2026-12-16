package de.schrittstadt;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

// Only the Android debugging shell can supply the computer's credentials.
public class Setup extends Activity {
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        String host = getIntent().getStringExtra("host");
        String pin = getIntent().getStringExtra("pin");
        String token = getIntent().getStringExtra("token");
        if (host != null && android.util.Patterns.IP_ADDRESS.matcher(host).matches()
                && pin != null && pin.matches("[a-f0-9]{64}")
                && token != null && token.matches("[a-f0-9]{64}")) {
            getSharedPreferences("receiver", MODE_PRIVATE).edit()
                    .putString("host", host).putString("pin", pin).putString("token", token).apply();
            startActivity(new Intent(this, Main.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP));
        }
        finish();
    }
}
