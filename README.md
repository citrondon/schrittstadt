# Schrittstadt v0.1.0-alpha

Schrittstadt is a German-language pixel-art city builder for treadmill walks. Your walking distance grows a town, earns resources, and unlocks buildings and adventures for you and your hamster. Set the treadmill speed with its own controls.

![Schrittstadt's village path at the start of a new game](docs/schrittstadt.png)

## Tested on Linux

- **Local play in Chromium.** The source launcher started, a manual round could be paused and resumed, and the saved round and town progress survived reload. Menu navigation, search, favourites and demo controls passed the browser test.
- **Automated logic checks.** The Python and JavaScript suites covered areas including save migration, the 50-metre town-sign quest, city-file validation, and simulated watch data. The Chromium test used simulated watch and online responses.
- **Outside this alpha's test coverage.** Real Pixel Watch 2 setup and sensor sync, hosted online play and PostgreSQL integration, Windows, and packaged builds. The Linux source archive contains no watch APK or desktop installer.

## Start the game

Use Python 3.12 and a current browser on Linux. Run these commands from the extracted source directory.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python start.py
```

The launcher opens [Schrittstadt in your browser](http://127.0.0.1:8731/). Set your pace with **− / +**, select **Starten**, use Space to pause or resume, and select **Beenden → Runde speichern** to save. Keep using the same browser profile and address to see your saves. Manual play needs no account or watch.

## Walk with an Android phone

Install [Schrittstadt Import](phone/Schrittstadt-Import.apk) on Android 14 or newer. Connect the phone and PC to the same home network. Open **Live mit dem Handy** on the phone and select **Uhrsymbol → Handy koppeln** on the PC. Follow the [German setup guide](docs/android.md) to pair the devices and start a walk. No watch is required.

## Local checks

Run `.venv/bin/python -B -m unittest discover -s tests` and, with Node.js 24, `node --test tests/*.mjs`. See the [release notes](RELEASE_NOTES.md) and [third-party notices](THIRD_PARTY_NOTICES.md). The project code is available under the [MIT License](LICENSE).
