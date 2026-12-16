# Schrittstadt 10.2.1

- In der Ego-Ansicht zeichnet das Spiel nur noch die Stadtbereiche im Blickfeld. Wenn die Kamera stillsteht, entfällt die erneute Sichtprüfung.
- Im ersten Rundgang führt „Handy oder Uhr“ zur Geräteauswahl. Der Zurück-Pfeil bringt dich zum selben Schritt der Einführung.
- Der Import erkennt weitere beschädigte Sicherungen, etwa rückläufige Schrittzahlen und ungültige Tagesdaten. Die Berechnung der Tagesaufgaben braucht bei langen Spielverläufen weniger Datumsabfragen.
- Wenn ein bereits installiertes Update beschädigt ist, prüft der neue Starter die vorherige signierte Version und verwendet andernfalls die mitgelieferte Ausgabe.

Installiere das vollständige Desktop-Paket für die verbesserte Wiederherstellung im Starter. Das signierte Offline-Update enthält nur die Änderungen am Spiel. Android 1.4 und die Wear-OS-App bleiben kompatibel.

# Schrittstadt 10.2.0

- Die 3D-Kamera folgt dir schräg von oben, auch bei Besuchen. Mit **3** öffnest du die 3D-Ansicht und mit **V** wechselst du zwischen Übersicht und Ego-Perspektive.
- Figuren, Hamster und Beete übernehmen die gespeicherten Designs. Gebäude, saisonale Bäume, Abendbeleuchtung und Spaziergänger machen die Stadt lebendiger.
- Die Bedienelemente im Stadt- und Figureneditor bleiben auch auf kleineren Bildschirmen erreichbar.

Unter Windows kannst du das vollständige Setup verwenden. Für Version 10.1.1 genügt auch das signierte Windows-Update im Menü **Esc → Spiel & Optionen → Offline-Updates**. Die Android-App 1.4 und die Wear-OS-App bleiben kompatibel.

# Schrittstadt 10.1.1

- Correct walking-time estimates for grouped step updates. Preserve manual kilometre records when adding sensor data.
- Count new online distances in the Berlin week of the walk start. Ignore empty device sessions after confirming receipt.
- Preserve calibration in the pairing flow and in pre-import backups. Show stale sensor readings and expired codes accurately.
- Android 1.4 checks calibration before starting, gives permission guidance and keeps damaged archives from blocking later uploads.

Install the full desktop package. Android 1.3 and the existing Wear OS app remain compatible. Older saves and previously posted scores are not recalculated.

# Schrittstadt 10.1.0

- Choose an Android phone, a watch or manual play on first launch.
- Install the Android app and pair it using separate QR codes. The pairing code stays local and expires after three minutes.
- Check reception, sensor availability and the first 20 steps. Copy a status-only diagnostic report when asking for help.

Use the full desktop package and Android app 1.3 for this update. See the [German quick start](docs/android.md).

# Schrittstadt 10.0.1

- Pair an Android 14+ phone over your home network to count steps live without a watch. You can also import recorded walks and runs from Health Connect. See the [phone setup guide](docs/android.md).
- Town signs now fit long names and population counts on separate rows. Small crests and flags use aligned pixels in the town views.
- This source distribution includes the Wear OS app, private group database migrations, desktop build scripts and a [German guide](docs/guide-de.md).
- Use the full source download or a new desktop build for this upgrade. A signed interface update alone cannot update the local receiver.

See the [README](README.md) for setup, [third-party notices](THIRD_PARTY_NOTICES.md) and the [MIT License](LICENSE).
