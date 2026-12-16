"""Local Wear OS setup. Never log pairing codes or device credentials."""

import hashlib
import ipaddress
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import threading
from bridge import DATA, profile_dir, provision, PORT

LOCK = threading.Lock()
APK = Path(__file__).resolve().parent / "wear" / "Schrittstadt.apk"


def adb_path():
    for path in [
        shutil.which("adb"),
        *(
            Path(p) / "platform-tools" / ("adb.exe" if os.name == "nt" else "adb")
            for p in (
                os.getenv("ANDROID_HOME"),
                os.getenv("ANDROID_SDK_ROOT"),
                Path.home() / "Downloads",
                Path.home(),
                Path.home() / "Android/Sdk",
                Path.home() / "AppData/Local/Android/Sdk",
            )
            if p
        ),
    ]:
        if path and Path(path).is_file():
            return str(path)
    return None


def adb(*args, secret="", timeout=15):
    path = adb_path()
    if not path:
        raise ValueError("ADB fehlt. Entpacke die Platform-Tools im Benutzerordner.")
    out = subprocess.run(
        [path, *args],
        text=True,
        input=secret,
        timeout=timeout,
        capture_output=True,
        encoding="utf-8",
        errors="replace",
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    if out.returncode:
        raise ValueError(
            "ADB meldet einen Fehler. Prüfe Kopplung, Port und Bestätigung auf der Uhr."
        )
    return out.stdout.strip()


def endpoint(s):
    if not isinstance(s, str) or not re.fullmatch(r"[0-9.]{7,15}:[0-9]{1,5}", s):
        raise ValueError("IP und Port der Uhr fehlen.")
    host, port = s.split(":")
    ip = ipaddress.IPv4Address(host)
    if not 1 <= int(port) <= 65535 or not any(
        ip in ipaddress.ip_network(net)
        for net in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
    ):
        raise ValueError("Bitte eine lokale IPv4-Adresse mit Port angeben.")
    return str(ip) + ":" + str(int(port))


def discover():
    found = {"connect": [], "pairing": []}

    def add(kind, value):
        try:
            addr = endpoint(value)
        except ValueError:
            return
        if addr not in found[kind]:
            found[kind].append(addr)

    if not adb_path():
        return found
    for line in adb("devices").splitlines():
        if line.endswith("\tdevice"):
            add("connect", line.split()[0])
    try:
        for line in adb("mdns", "services").splitlines():
            for kind in found:
                if "_adb-tls-" + kind in line:
                    add(kind, line.split()[-1])
    except ValueError:
        pass
    if shutil.which("avahi-browse"):
        for kind in found:
            try:
                lines = subprocess.run(
                    ["avahi-browse", "-prt", "_adb-tls-" + kind + "._tcp"],
                    text=True,
                    capture_output=True,
                    timeout=4,
                ).stdout.splitlines()
                for line in lines:
                    f = line.split(";")
                    if len(f) > 8 and f[0] == "=":
                        add(kind, f[7] + ":" + f[8])
            except (OSError, subprocess.TimeoutExpired):
                pass
    return found


def address_for(device):
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as route:
        route.connect((device.split(":")[0], PORT))
        return route.getsockname()[0]


def install(profile, device):
    device = endpoint(device)
    host = address_for(device)
    adb("connect", device)

    def watch(*args, **kw):
        return adb("-s", device, *args, **kw)

    if "feature:android.hardware.type.watch" not in watch(
        "shell", "pm", "list", "features"
    ):
        raise ValueError("Dieses Gerät ist keine Wear-OS-Uhr.")
    ident = watch("shell", "settings", "get", "secure", "android_id")
    if not re.fullmatch("[a-fA-F0-9]{8,32}", ident):
        raise ValueError("Uhr konnte nicht identifiziert werden.")
    digest = hashlib.sha256(ident.encode()).hexdigest()
    directory = profile_dir(profile)
    binding = directory / "device"
    for f in [DATA / "device", *(DATA / "profiles").glob("*/device")]:
        if f.is_file() and (f == binding) != (f.read_text() == digest):
            raise ValueError(
                "Diese Uhr oder dieses Profil ist bereits anders zugeordnet."
            )
    if (
        profile != "default"
        and not (DATA / "device").exists()
        and (DATA / "watch.token").exists()
        and "package:" in watch("shell", "pm", "list", "packages", "de.schrittstadt")
    ):
        raise ValueError("Vorhandene Uhr zuerst im ursprünglichen Profil bestätigen.")
    if "Success" not in watch("install", "-r", str(APK), timeout=90):
        raise ValueError("Installation auf der Uhr fehlgeschlagen.")
    pin, token = provision(host, profile)
    cmd = f"am start -W -n de.schrittstadt/.Setup --es host {host} --es pin {pin} --es token {token}\n"
    if "Status: ok" not in watch("shell", "-T", "sh", secret=cmd):
        raise ValueError("Einrichtung auf der Uhr fehlgeschlagen.")
    binding.write_text(digest)
    (directory / "watch-address").write_text(device)
    return {"host": host, "device": device}


def firewall(device, host):
    ip = endpoint(device).split(":")[0]
    if address_for(device) != host:
        raise ValueError("PC-Adresse hat sich geändert. Bitte neu einrichten.")
    if sys.platform == "win32":
        # Elevate only a fixed rule with two validated numeric addresses.
        args = f"advfirewall firewall add rule name=Schrittstadt-{ip} dir=in action=allow protocol=TCP localip={host} remoteip={ip} localport={PORT} profile=private"
        cmd = [
            "powershell.exe",
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            f"$p=Start-Process -Wait -PassThru -Verb RunAs -FilePath netsh.exe -ArgumentList '{args}'; exit $p.ExitCode",
        ]
    elif shutil.which("ufw") and shutil.which("pkexec"):
        cmd = [
            "pkexec",
            shutil.which("ufw"),
            "allow",
            "in",
            "proto",
            "tcp",
            "from",
            ip,
            "to",
            host,
            "port",
            str(PORT),
            "comment",
            "Schrittstadt",
        ]
    else:
        raise ValueError(
            f"Bitte manuell nur TCP von {ip} zu {host} auf Port {PORT} zulassen."
        )
    if subprocess.run(cmd, timeout=90, capture_output=True).returncode:
        raise ValueError("Freigabe abgebrochen oder nicht möglich.")


def handle(profile, command, data):
    directory = profile_dir(profile)
    if not LOCK.acquire(blocking=False):
        raise ValueError("Einrichtung läuft bereits.")
    try:
        if command == "discover":
            info = {
                "adb": bool(adb_path()),
                "configured": (directory / "watch.token").exists(),
                **discover(),
            }
            if (directory / "watch-address").exists():
                info.update(
                    device=(directory / "watch-address").read_text(),
                    host=(directory / "address").read_text(),
                )
            return info
        if command == "pair":
            code = data.get("code", "")
            if not isinstance(code, str) or not re.fullmatch("[0-9]{6}", code):
                raise ValueError("Sechsstelligen Code eingeben.")
            if "Successfully paired" not in adb(
                "pair", endpoint(data.get("address")), secret=code + "\n"
            ):
                raise ValueError("Bitte neuen Kopplungscode und Kopplungsport prüfen.")
            return {"paired": True}
        if command == "install":
            return install(profile, data.get("address"))
        if command == "phone-firewall":
            device = endpoint(f"{data.get('phone')}:{PORT}")
            host = address_for(device)
            if data.get("host") != host:
                raise ValueError("PC-Adresse hat sich geändert. Bitte neu koppeln.")
            firewall(device, host)
            return {"ok": True}
        if command in ("probe", "firewall"):
            device = endpoint((directory / "watch-address").read_text())
            host = str(ipaddress.IPv4Address((directory / "address").read_text()))
            if command == "firewall":
                if data.get("confirm") != device or data.get("host") != host:
                    raise ValueError("Adressen erneut prüfen.")
                firewall(device, host)
                return {"ok": True}
            import bridge

            test = bridge.Bridge()
            test.start(profile)
            try:
                adb(
                    "-s",
                    device,
                    "shell",
                    "toybox",
                    "nc",
                    "-z",
                    "-w",
                    "3",
                    host,
                    str(PORT),
                    timeout=6,
                )
                return {"reachable": True}
            except (ValueError, subprocess.TimeoutExpired):
                return {"reachable": False}
            finally:
                test.stop()
        raise ValueError("Unbekannter Schritt.")
    finally:
        LOCK.release()
