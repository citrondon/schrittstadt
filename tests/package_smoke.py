"""Install only on disposable hosted CI runners. Never target a user's desktop."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from updates import BASE, PLATFORM


def smoke():
    if os.getenv("RUNNER_ENVIRONMENT") != "github-hosted":
        raise RuntimeError("Run on a disposable GitHub-hosted runner only")
    windows = sys.platform == "win32"
    release = Path("release").resolve()
    if windows:
        folder = Path(os.environ["LOCALAPPDATA"]) / "Programs" / "Schrittstadt"
        if folder.exists():
            raise RuntimeError("Unexpected pre-existing installation")
        subprocess.run([release / "Schrittstadt-Setup.exe", "/S"], check=True, timeout=90)
        command = [folder / "Schrittstadt.exe"]
    else:
        command = [release / "Schrittstadt-x86_64.AppImage", "--appimage-extract-and-run"]

    port = "18919"
    origin = "http://127.0.0.1:" + port

    def request(path):
        req = Request(origin + path, data=b"", headers={"Origin": origin, "X-Schrittstadt": "watch"})
        with urlopen(req, timeout=4) as response:
            return json.load(response)

    process = subprocess.Popen(command + ["--no-browser"], env=dict(os.environ, SCHRITTSTADT_PORT=port))
    try:
        for _ in range(60):
            if process.poll() is not None:
                raise RuntimeError("Launcher exited early")
            try:
                status = request("/updates/status")
                break
            except OSError as error:
                last_error = error
                time.sleep(0.5)
        else:
            raise TimeoutError("Launcher did not answer the status request") from last_error
        assert status["version"] == BASE and status["platform"] == PLATFORM, status
        for asset in ["index.html", "app.js", "phoneSetup.js", "vendor/qrcode.js"]:
            with urlopen(origin + "/" + asset, timeout=5) as response:
                assert response.read() == (Path("dist") / asset).read_bytes(), asset
        assert request("/quit")["ok"]
        assert process.wait(timeout=20) == 0
    finally:
        if process.poll() is None:
            process.kill()
            process.wait()
    if windows:
        subprocess.run([folder / "Deinstallieren.exe", "/S"], check=True, timeout=60)
        for _ in range(100):
            if not (folder / "Schrittstadt.exe").exists() and not (folder / "_internal").exists():
                break
            time.sleep(0.25)
        else:
            raise RuntimeError("Uninstall incomplete")
    print("Package smoke test passed", PLATFORM, BASE)


if __name__ == "__main__":
    smoke()
