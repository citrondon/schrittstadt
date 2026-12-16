package de.schrittstadt.health;

import android.app.Activity;
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import android.content.pm.PackageManager;
import android.health.connect.*;
import android.health.connect.datatypes.*;
import android.health.connect.datatypes.units.Length;
import android.os.Bundle;
import android.os.OutcomeReceiver;
import android.widget.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import static android.health.connect.datatypes.ExerciseSessionType.*;

public class Main extends Activity {
    private static final String[] ACCESS = {
        "android.permission.health.READ_EXERCISE", "android.permission.health.READ_DISTANCE"
    };
    private LinearLayout list;
    private HealthConnectManager health;
    private int generation;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        health = getSystemService(HealthConnectManager.class);
        ScrollView scroll = new ScrollView(this);
        list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        int pad = Math.round(24 * getResources().getDisplayMetrics().density);
        list.setPadding(pad, pad * 2, pad, pad * 2);
        scroll.addView(list);
        setContentView(scroll);
        home();
    }

    private void label(String value, int size) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(0xff183c45);
        view.setPadding(0, 20, 0, 24);
        view.setTextIsSelectable(true);
        list.addView(view);
    }

    private void action(String value, Runnable task) {
        Button button = new Button(this);
        button.setAllCaps(false);
        button.setText(value);
        button.setOnClickListener(v -> task.run());
        list.addView(button);
    }

    private void home() {
        generation++;
        list.removeAllViews();
        label("Schrittstadt Import", 26);
        action("Live mit dem Handy", () -> startActivity(new android.content.Intent(this, de.schrittstadt.Main.class)));
        label("Health Connect", 20);
        label("Die App sucht in Health Connect nach Trainings und Distanzen der letzten 30 Tage. Du kannst auch den Zeitraum einer einzelnen Runde auswählen. Der Import überträgt Startzeit, Dauer und Meter per Code. Den Zugriff kannst du in Health Connect widerrufen.", 16);
        action("Trainings anzeigen", () -> {
            for (String permission : ACCESS) {
                if (checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(ACCESS, 1);
                    return;
                }
            }
            sessions();
        });
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        for (String permission : ACCESS) {
            if (checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
                home();
                label("Bitte in Health Connect Training und Distanz für Schrittstadt Import freigeben.", 16);
                return;
            }
        }
        sessions();
    }

    private void sessions() {
        int current = ++generation;
        list.removeAllViews();
        label("Runden der letzten 30 Tage", 23);
        action("Aktualisieren", this::sessions);
        action("Zeitraum selbst wählen", this::chooseRange);
        Instant now = Instant.now();
        TimeRangeFilter range = new TimeInstantRangeFilter.Builder()
            .setStartTime(now.minus(Duration.ofDays(30))).setEndTime(now).build();
        var request = new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class)
            .setTimeRangeFilter(range).setAscending(false).setPageSize(1000).build();
        health.readRecords(request, getMainExecutor(), new OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>, HealthConnectException>() {
            public void onError(HealthConnectException e) {
                if (current == generation) failure();
            }
            public void onResult(ReadRecordsResponse<ExerciseSessionRecord> response) {
                if (current != generation) return;
                int count = 0;
                for (ExerciseSessionRecord item : response.getRecords()) {
                    if (item.getEndTime().isAfter(now)) continue;
                    String type;
                    switch (item.getExerciseType()) {
                        case EXERCISE_SESSION_TYPE_RUNNING_TREADMILL: type = "Laufband"; break;
                        case EXERCISE_SESSION_TYPE_WALKING: type = "Gehen"; break;
                        case EXERCISE_SESSION_TYPE_RUNNING: type = "Laufen"; break;
                        case EXERCISE_SESSION_TYPE_HIKING: type = "Wandern"; break;
                        case EXERCISE_SESSION_TYPE_OTHER_WORKOUT: type = "Sonstiges · nur Geh- oder Laufrunden wählen"; break;
                        default: continue;
                    }
                    String title = type + " · " + DateTimeFormatter.ofPattern("dd.MM. HH:mm")
                        .withZone(ZoneId.systemDefault()).format(item.getStartTime());
                    action(title, () -> distance(item.getStartTime(), item.getEndTime(),
                        item.getMetadata().getDataOrigin(), title));
                    count++;
                }
                if (count == 0) {
                    label(response.getRecords().isEmpty()
                        ? "Health Connect liefert für die letzten 30 Tage keine Trainingseinheiten."
                        : "Es sind Trainings vorhanden, aber keine passende abgeschlossene Geh- oder Laufrunde.", 17);
                    readDistance(range, null, current, meters -> label(meters > 0
                        ? "Streckendaten vorhanden. Wähle oben den Zeitraum deiner Runde."
                        : "Auch Streckendaten fehlen. Synchronisiere die Uhr mit der Fitbit-App und prüfe dort die Verbindung zu Health Connect. Tippe danach auf Aktualisieren.", 17));
                }
            }
        });
    }

    private void failure() {
        home();
        label("Health Connect konnte die Daten nicht lesen. Bitte Freigaben prüfen und erneut versuchen.", 17);
    }

    private void chooseRange() {
        ZonedDateTime end = ZonedDateTime.now().truncatedTo(ChronoUnit.MINUTES);
        editRange(end.minusMinutes(30), end);
    }

    private void editRange(ZonedDateTime start, ZonedDateTime end) {
        generation++;
        list.removeAllViews();
        label("Zeitraum deiner Runde", 23);
        label("Wähle nur die Zeit, in der du gegangen oder gelaufen bist. Health Connect summiert die Strecke aller Quellen in diesem Zeitraum, auch andere Aktivitäten.", 16);
        DateTimeFormatter format = DateTimeFormatter.ofPattern("dd.MM.yyyy · HH:mm");
        action("Start · " + format.format(start), () -> pick(start, value -> editRange(value, value.plus(Duration.between(start, end)))));
        action("Ende · " + format.format(end), () -> pick(end, value -> editRange(start, value)));
        Instant now = Instant.now();
        if (start.isBefore(end) && !end.toInstant().isAfter(now)
                && !start.toInstant().isBefore(now.minus(Duration.ofDays(30)))
                && Duration.between(start, end).toHours() < 24) {
            action("Strecke ermitteln", () -> distance(start.toInstant(), end.toInstant(), null,
                format.format(start) + " bis " + format.format(end)));
        } else {
            label("Wähle einen abgeschlossenen Zeitraum unter 24 Stunden innerhalb der letzten 30 Tage.", 16);
        }
        action("Zurück zur Auswahl", this::sessions);
    }

    private void pick(ZonedDateTime initial, java.util.function.Consumer<ZonedDateTime> accept) {
        DatePickerDialog date = new DatePickerDialog(this, (view, year, month, day) -> {
            new TimePickerDialog(this, (clock, hour, minute) ->
                accept.accept(ZonedDateTime.of(year, month + 1, day, hour, minute, 0, 0, initial.getZone())),
                initial.getHour(), initial.getMinute(), true).show();
        }, initial.getYear(), initial.getMonthValue() - 1, initial.getDayOfMonth());
        date.getDatePicker().setMaxDate(System.currentTimeMillis());
        date.show();
    }

    private void readDistance(TimeRangeFilter range, DataOrigin origin, int current,
                              java.util.function.LongConsumer accept) {
        var builder = new AggregateRecordsRequest.Builder<Length>(range)
            .addAggregationType(DistanceRecord.DISTANCE_TOTAL);
        if (origin != null) builder.addDataOriginsFilter(origin);
        health.aggregate(builder.build(), getMainExecutor(), new OutcomeReceiver<AggregateRecordsResponse<Length>, HealthConnectException>() {
            public void onError(HealthConnectException e) {
                if (current == generation) failure();
            }
            public void onResult(AggregateRecordsResponse<Length> result) {
                if (current != generation) return;
                Length total = result.get(DistanceRecord.DISTANCE_TOTAL);
                accept.accept(total == null ? 0 : Math.round(total.getInMeters()));
            }
        });
    }

    private void distance(Instant start, Instant end, DataOrigin origin, String title) {
        int current = ++generation;
        list.removeAllViews();
        label(title, 22);
        action("Zeitraum ändern", () -> editRange(start.atZone(ZoneId.systemDefault()), end.atZone(ZoneId.systemDefault())));
        action("Zurück zur Auswahl", this::sessions);
        var range = new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build();
        readDistance(range, origin, current, meters -> {
            long seconds = Duration.between(start, end).getSeconds();
            if (meters < 1) {
                label(origin == null ? "Keine Strecke in diesem Zeitraum. Prüfe die Uhrzeit und die Synchronisierung."
                    : "Die Trainings-App liefert keine Strecke. Über „Zeitraum ändern“ kannst du alle Quellen prüfen.", 17);
                return;
            }
            if (seconds < 1 || seconds > 86400 || meters > 200000 || meters * 3.6 > seconds * 45) {
                label("Strecke oder Dauer unplausibel. Bitte prüfe den Zeitraum.", 17);
                return;
            }
            label(meters + " m · " + seconds / 60 + " min " + seconds % 60 + " s inklusive Pausen", 18);
            label("Am PC unter dem Uhrsymbol → Health Connect eingeben", 16);
            label(Transfer.encode(start.getEpochSecond(), seconds, meters), 24);
        });
    }
}
