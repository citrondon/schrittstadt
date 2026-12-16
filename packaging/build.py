"""Run from the checkout root with the release dependencies installed."""

from pathlib import Path
import shutil
import subprocess
import sys
import hashlib
import urllib.request


def run(*args, **kwargs):
    subprocess.run(args, check=True, **kwargs)


def build():
    build = Path("build")
    output = build / ("out" if sys.platform == "win32" else "linux-out")
    release = Path("release")
    release.mkdir(exist_ok=True)
    windows = sys.platform == "win32"
    run(
        sys.executable,
        "-m",
        "PyInstaller",
        "--noconfirm",
        "--clean",
        "--name",
        "Schrittstadt",
        "--distpath",
        str(output),
        "--workpath",
        "build/pyi",
        "--specpath",
        ".",
        "--add-data",
        "dist:dist",
        "--add-data",
        "wear/Schrittstadt.apk:wear",
        *(["--windowed", "--icon", "packaging/icon.ico"] if windows else []),
        "start.py",
    )
    if windows:
        run("makensis", "packaging/game.nsi")
        return
    root = build / "Schrittstadt.AppDir"
    if root.exists():
        shutil.rmtree(root)
    root.mkdir()
    shutil.copytree(output / "Schrittstadt", root / "usr", symlinks=True)
    shutil.copy("dist/icon.png", root / "schrittstadt.png")
    (root / ".DirIcon").symlink_to("schrittstadt.png")
    (root / "AppRun").write_text('#!/bin/sh\nexec "$APPDIR/usr/Schrittstadt" "$@"\n')
    (root / "AppRun").chmod(0o755)
    (root / "Schrittstadt.desktop").write_text(
        "[Desktop Entry]\nType=Application\nName=Schrittstadt\nExec=Schrittstadt\nIcon=schrittstadt\nCategories=Game;SportsGame;\n"
    )
    runtime = build / "runtime"
    if not runtime.exists():
        urllib.request.urlretrieve(
            "https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64",
            runtime,
        )
    data = runtime.read_bytes()
    if (
        hashlib.sha256(data).hexdigest()
        != "617aa77314d57c8b8e4fae9c3f0b35af7b30d5529cb69e98f64f92510ed98a46"
    ):
        raise ValueError("AppImage runtime checksum mismatch")
    app = release / "Schrittstadt-x86_64.AppImage"
    run(
        "mksquashfs",
        root,
        app,
        "-offset",
        str(len(data)),
        "-noappend",
        "-comp",
        "gzip",
        "-no-progress",
        "-all-root",
    )
    # -noappend recreates the target, including the reserved runtime prefix.
    with app.open("r+b") as output_file:
        output_file.write(data)
    app.chmod(0o755)
    shutil.copy("packaging/Schrittstadt-Linux.sh", release)


if __name__ == "__main__":
    build()
