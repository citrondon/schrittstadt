# Schrittstadt 8.6.3 · Das erste Ortsschild

Schrittstadt läuft auf deinem eigenen Rechner. Du kannst direkt mit dem Laufband losgehen, eine Stadt bauen und über Dateien mit einem Freund spielen. Der PC steuert das Laufband nicht. Stelle das Tempo mit deiner Fernbedienung ein.

## Erste Runde

1. **Windows x64** · Öffne `Schrittstadt-Setup.exe`. Der Installer legt Verknüpfungen auf dem Desktop und im Startmenü an. Der Installer hat kein Windows-Herausgeberzertifikat. Windows kann eine Warnung anzeigen. Verwende nur eine Datei aus vertrauenswürdiger Quelle.
2. **Linux x86-64** · Lege `Schrittstadt-x86_64.AppImage` an einem festen Ort ab, erlaube in den Dateieigenschaften das Ausführen und öffne die Datei. Falls der normale Start scheitert, öffne das beiliegende Skript `Schrittstadt-Linux.sh` im selben Ordner oder starte das Spiel mit `./Schrittstadt-x86_64.AppImage --appimage-extract-and-run`.
3. Der Standardbrowser öffnet [Schrittstadt auf diesem PC](http://127.0.0.1:8731/). Verwende immer dasselbe Browserprofil. Für die manuelle Runde brauchst du weder Konto noch Uhr noch Python. Wähle in der Ortsschild-Quest die Namen für dein Team und deine Stadt. Stelle das Tempo im Spiel passend zum Laufband ein. Die Leertaste pausiert und startet wieder. Mit **Beenden → Runde speichern** schließt du die Runde ab.
4. Über den Stadtnamen oben wechselst du zwischen lokalen Profilen. Mit **Esc → Ortsschild-Quest** kannst du die sechs Stationen wiederholen. **Esc → Spiel speichern & schließen** beendet auch den lokalen Starter. Schließt du nur den Tab, läuft der Starter weiter.

Falls bereits eine ältere Ausgabe läuft, beende und speichere zuerst die Runde, stoppe den bisherigen Starter und öffne dann die neue Ausgabe. Der ursprüngliche Spielstand bleibt im ersten Profil. Das Löschen der Browserdaten entfernt lokale Spielstände. Unter **Einstellungen & Sicherung** kannst du deine eigene Sicherung herunterladen und später wieder einlesen. Profile sind keine passwortgeschützten Konten. Personen mit Zugriff auf dasselbe Browserprofil können zwischen ihnen wechseln.

## Das erste Ortsschild

Dein Hamster führt dich durch sechs Kapitel. Gestalte euer Team, wähle Haus und Wappen und gehe insgesamt 50 Meter. Du kannst mehrere Runden laufen oder die Pixel Watch nutzen. Der Knopf **Quest** zeigt den Fortschritt und bringt dich nach einer Pause wieder zum aktuellen Kapitel. Die Demo zählt nicht.

Ein Park kostet 2 Gold und 1 Holz. Ein vorhandener Park und bereits gelaufene Meter zählen ebenfalls. Bei der Einweihung erhältst du einmalig den Titel „Stadtgründer“ und dein Hamster einen goldenen Schal. Du kannst die Einführung überspringen und später im Menü erneut starten.

Klicke oben auf **Schrittstadt** oder öffne **Inventar**. Im **Ankleideraum** kannst du neue Stücke anprobieren und drei Looks vormerken. Ein Schloss zeigt, welches Ziel noch fehlt. **Stadt gestalten** öffnet die Vorschau für Wappen, Garten und Haus. Erst **Übernehmen** speichert deine Auswahl und vorgemerkte Looks.

## Gemeinsam spielen

Öffne mit **F8** den Freundschaftsbahnhof. Wähle **Meine Stadt verschicken**, optional eine abgeschlossene Runde als Laufgeist und dann **Stadtkarte herunterladen**. Gib deinem Freund nur diese Datei. Über **Stadtkarte öffnen** sieht er die Vorschau und kann die Karte übernehmen. Ihr könnt eure Karten auch in umgekehrter Richtung austauschen.

- Eine **.schrittstadt** enthält eine öffentliche Profilkennung, Spieler- und Stadtnamen, den Stadtplan mit Gleisen und Gebäuden, Region, Bewohnerzahl, Tiere und Drachenform. Ab 8.6 sehen Freunde auch das aktive Outfit, den Hamster und die Gestaltung von Haus und Wappen. Gespeicherte Lieblingsoutfits und der Hamstername bleiben privat. Für Freunde mit 8.5 wähle beim Export **8.5 · Klassisch ohne Gestaltung**. Ein optionaler Laufgeist enthält relative Zeiten, Strecke und Tempo einschließlich Pausen. Puls, Gewicht, Datum, Schrittzahlen, Uhrenkennung und private Chronik bleiben auf deinem PC.
- Eine **.json** ist eine persönliche Sicherung. Sie kann sensible Trainingsdaten enthalten. Bewahre sie privat auf.
- Eine **.ssupdate** aktualisiert das Spiel. Nur unter **Esc → Offline-Updates** öffnen.

Der Bahnhof speichert eine Partnerstadt. Du besuchst eine Momentaufnahme im Stadtplan oder in 3D mit WASD und Maus. Für die 3D-Ansicht wird WebGL 2 benötigt. Beim ersten Besuch eröffnet ihr eine Handelsroute. Je 500 weitere Trainingsmeter gibt es der Reihe nach 5 Holz, 5 Stein, 5 Nahrung und 15 Gold. Eine aktualisierte Karte desselben Profils behält den Fortschritt. Ein anderer Partner beginnt eine neue Route.

**Gegen … antreten** wählt den Laufgeist für deine nächste Runde. Verglichen wird die Strecke nach dessen Laufzeit, einschließlich Pausen. Am Bahnhof siehst du Siege, Remis und Niederlagen. Es gibt keine automatische Online-Synchronisierung. Tauscht für einen neuen Stand wieder eine Datei aus.

## Pixel Watch 2 einrichten

PC und Uhr müssen im selben privaten WLAN sein. Der Assistent benötigt einmalig die [Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools?hl=de). Entpacke den Ordner `platform-tools` in deinen Benutzerordner oder in Downloads. Die Uhren-App wird mit dem Spiel geliefert.

1. Wähle das passende Profil und öffne **Pixel Watch → Uhr einrichten & prüfen**. Die Uhr wird mit diesem Profil verknüpft.
2. Aktiviere auf der Uhr die Entwickleroptionen mit sieben Berührungen der Build-Nummer unter **System → Info → Versionen**. Schalte ADB-Debugging und Debugging über WLAN ein.
3. Öffne die Kopplung per Code. Gib die angezeigte Adresse und den sechsstelligen Code nur im lokalen Assistenten ein. Danach gilt die Adresse mit dem Verbindungsport von der Hauptseite des WLAN-Debuggings.
4. Installiere Schrittstadt auf der Uhr. Prüfe die Verbindung. Nur bei Bedarf kannst du nach Bestätigung eine dauerhafte Firewall-Ausnahme für TCP 8732 von dieser Uhr zu diesem PC anlegen. Unter Linux setzt der Assistent dafür UFW und pkexec voraus.
5. Schalte das Debugging nach der Einrichtung wieder aus. Lass WLAN an, erlaube auf der Uhr die benötigten Sensoren und aktiviere den Empfang am PC. Starte die Runde auf der Uhr. Schritte und Schrittlänge liefern eine Schätzung von Strecke und Tempo. Du kannst mit der Laufbandanzeige kalibrieren.

Bei geänderter Netzwerkadresse öffne den Assistenten im bisherigen Profil erneut. Empfänger und Schlüssel bleiben in deinem lokalen Benutzerverzeichnis. Du kannst immer auch ohne Uhr gehen.

## Updates

Beende das Training und den Empfang. Wähle unter **Esc → Offline-Updates** die passende Datei. Der Starter prüft Signatur, Plattform und Versionsnummer und zeigt eine Vorschau. Erst **Sichern & installieren** sichert die Spielstände dieses Browsers und wechselt die Spieldateien. Wenn der Start nicht binnen 45 Sekunden bestätigt wird, lädt der Starter wieder die vorherige Ausgabe. Die Sicherung vor dem Update kannst du im selben Menü herunterladen und unter **Einstellungen & Sicherung** einlesen.

Das Updateformat ist für die Spieloberfläche und Spiellogik gedacht. Änderungen am lokalen Starter, Uhrenempfänger oder an der APK werden mit einer neuen vollständigen Ausgabe verteilt.

## Entwicklung

Für den Quellstart mit Python 3.12 installiere die Abhängigkeiten aus `packaging/requirements.txt` in einer virtuellen Umgebung und starte `python start.py`. Ein unabhängiger Test ist über die Umgebungsvariable `SCHRITTSTADT_PORT` möglich. Ein anderer Port hat eigene Browserdaten.

```sh
python -m pip install -r packaging/requirements.txt
python -B -m unittest discover -s tests
node --test tests/*.mjs
python packaging/build.py
```

Die JavaScript-Tests verwenden Node 24. Für Windows wird zusätzlich NSIS mit makensis im Suchpfad benötigt, für Linux squashfs-tools. Der Linux-Build prüft die SHA-256-Prüfsumme der AppImage-Laufzeit. Pakete liegen anschließend im Ordner `release`. Der mitgelieferte Workflow kann ausschließlich manuell ausgelöst werden.

Zum Erstellen einer neuen Spielversion verwendet der Herausgeber `python packaging/sign_update.py 8.6.3` mit der tatsächlich vorgesehenen neuen Nummer. Dabei entstehen zwei signierte Pakete. Der private Ed25519-Schlüssel liegt außerhalb des Projekts unter `~/.local/share/schrittstadt/signing/friends-update.key`. Bewahre eine geschützte Kopie separat auf. Der Schlüssel gehört weder in Git noch in ein Installationspaket. Bei Verlust ist ein vollständiger neuer Starter mit neuem öffentlichem Schlüssel nötig.
