# Schrittstadt 10.1.1

Schrittstadt is a German-language pixel-art city builder for treadmill walks. Your walking distance grows a town, earns resources, and unlocks buildings and adventures for you and your hamster. Set the treadmill speed with its own controls.

![Schrittstadt's village path at the start of a new game](docs/schrittstadt.png)

[Download für Windows, Linux und Android](https://github.com/citrondon/schrittstadt/releases/tag/v10.1.1) · [Deutsche Anleitung](docs/guide-de.md) · [Android-Handy einrichten](docs/android.md) · [Pixel Watch einrichten](docs/guide-de.md#pixel-watch-2-einrichten)

## Start the game

Use Python 3.12 and a current browser on Linux. Run these commands from the extracted source directory.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python start.py
```

The launcher opens [Schrittstadt in your browser](http://127.0.0.1:8731/). Set your pace with **− / +**, select **Starten**, use Space to pause or resume, and select **Beenden → Runde speichern** to save. Keep using the same browser profile and address to see your saves. Manual play needs no account or watch.

## Walk with an Android phone

Install [Schrittstadt Import 1.4](phone/Schrittstadt-Import.apk) on Android 14 or newer. Connect the phone and PC to the same home network. Open **Live mit dem Handy** on the phone and select **Uhrsymbol → Handy koppeln** on the PC. Follow the [German setup guide](docs/android.md) to pair the devices and start a walk. No watch is required.

## Watch, online play and desktop builds

The watch setup wizard uses the bundled [Wear OS app](wear/Schrittstadt.apk). Online play requires an invitation. The [German guide](docs/guide-de.md) covers pairing, private groups and database setup. The SQL migrations are intended for an empty project.

To build an AppImage on Linux or a Windows installer on Windows, follow the [build instructions](docs/guide-de.md#entwicklung) or run the manual Friends Edition workflow. The source download includes both Android apps. Desktop installers are built separately.

## Local checks

Run `.venv/bin/python -B -m unittest discover -s tests` and, with Node.js 24, `node --test tests/*.mjs`. See the [release notes](RELEASE_NOTES.md) and [third-party notices](THIRD_PARTY_NOTICES.md). The project code is available under the [MIT License](LICENSE).
