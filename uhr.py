#!/usr/bin/env python3
"""Pair a Wear OS watch over ADB and provision its private receiver."""
import ipaddress
from pathlib import Path
import socket
import subprocess
import sys
import time

from bridge import provision


def adb(*args, **kwargs):
    return subprocess.run(["adb", *args], check=True, text=True, **kwargs)


def endpoint(prompt):
    address, port = input(prompt).strip().rsplit(":", 1)
    ip = ipaddress.IPv4Address(address)
    if not ip.is_private or ip.is_loopback or not 1 <= int(port) <= 65535:
        raise ValueError("Bitte die lokale IPv4-Adresse mit Port von der Uhr eingeben.")
    return f"{ip}:{int(port)}"


def setup(device, address):
    package = Path(__file__).resolve().parent / "wear" / "Schrittstadt.apk"
    features = adb("-s", device, "shell", "pm", "list", "features", capture_output=True).stdout
    if "feature:android.hardware.type.watch" not in features:
        raise ValueError("Dieses Gerät meldet sich nicht als Wear-OS-Uhr.")
    adb("-s", device, "install", "-r", str(package))
    pin, token = provision(address)
    # Pass the private key material over stdin so it is absent from the PC's process list.
    command = (f"am start -W -n de.schrittstadt/.Setup --es host {address} "
               f"--es pin {pin} --es token {token}\n")
    output = adb("-s", device, "shell", "-T", "sh", input=command, capture_output=True)
    if "Status: ok" not in output.stdout:
        raise ValueError("Die Uhr konnte die PC-Adresse nicht übernehmen. Wiederhole die Einrichtung.")
    print("Schrittstadt ist installiert. WLAN-Debugging darf jetzt wieder aus.")
    print("Im Spiel das Uhrsymbol anklicken und auf der Uhr »Starten« wählen.")


def main():
    print("Uhr und PC müssen im selben Heimnetz sein.")
    print("Uhr → Einstellungen → System → Info → Versionen → siebenmal Build-Nummer antippen.")
    print("Unter Entwickleroptionen ADB-Debugging und Debugging über WLAN aktivieren.")
    print("»Gerät mit Kopplungscode koppeln« öffnen. Den Code nur hier im Terminal eingeben.")
    if input("Bereits mit diesem Rechner per ADB gekoppelt? [j/N] ").strip().lower() not in ("ja", "j"):
        pair = endpoint("IP:Port im Fenster mit dem Kopplungscode > ")
        adb("pair", pair)
    print("Zurück zu »Debugging über WLAN«. Hier steht der Verbindungsport.")
    device = endpoint("IP:Port auf dieser Hauptseite > ")
    adb("connect", device)
    time.sleep(1)
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as route:
        route.connect((device.split(":")[0], 8732))
        address = route.getsockname()[0]
    setup(device, address)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError, EOFError, KeyboardInterrupt) as error:
        sys.exit(f"Einrichtung unterbrochen. {error}\nPrüfe die beiden Ports und starte ./uhr.py erneut.")
