#!/usr/bin/env python3
"""Pair a Wear OS watch over ADB and provision its private receiver."""

from getpass import getpass
import subprocess
import sys
from wizard import endpoint, handle


def main():
    print("Uhr und PC müssen im selben Heimnetz sein.")
    print(
        "Uhr → Einstellungen → System → Info → Versionen → siebenmal Build-Nummer antippen."
    )
    print("Unter Entwickleroptionen ADB-Debugging und Debugging über WLAN aktivieren.")
    print(
        "»Gerät mit Kopplungscode koppeln« öffnen. Den Code nur hier im Terminal eingeben."
    )
    if input(
        "Bereits mit diesem Rechner per ADB gekoppelt? [j/N] "
    ).strip().lower() not in ("ja", "j"):
        pair = endpoint(input("IP:Port im Fenster mit dem Kopplungscode > ").strip())
        handle(
            "default", "pair", {"address": pair, "code": getpass("Kopplungscode > ")}
        )
    print("Zurück zu »Debugging über WLAN«. Hier steht der Verbindungsport.")
    device = endpoint(input("IP:Port auf dieser Hauptseite > ").strip())
    handle("default", "install", {"address": device})
    print("Schrittstadt ist installiert. WLAN-Debugging darf jetzt wieder aus.")
    print("Im Spiel das Uhrsymbol anklicken und auf der Uhr »Starten« wählen.")


if __name__ == "__main__":
    try:
        main()
    except (
        OSError,
        ValueError,
        subprocess.CalledProcessError,
        EOFError,
        KeyboardInterrupt,
    ) as error:
        sys.exit(
            f"Einrichtung unterbrochen. {error}\nPrüfe die beiden Ports und starte ./uhr.py erneut."
        )
