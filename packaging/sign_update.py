"""Sign one complete game bundle offline, using the publisher's private key."""

import argparse
import io
import sys
import json
import zipfile
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import updates  # noqa: E402


def bundle(folder, version, platform, key):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr(
            "manifest.json",
            json.dumps(dict(host=1, version=version, platform=platform)),
        )
        for file in sorted(folder.rglob("*")):
            if file.is_symlink():
                raise ValueError("Keine Verknüpfungen im Update.")
            if file.is_file():
                z.write(file, file.relative_to(folder).as_posix())
    payload = buffer.getvalue()
    return updates.MAGIC + key.sign(updates.MAGIC + payload) + payload


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("version")
    args.add_argument(
        "--key",
        type=Path,
        default=Path.home() / ".local/share/schrittstadt/signing/friends-update.key",
    )
    args.add_argument("--out", type=Path, default=ROOT / "release")
    a = args.parse_args()
    if updates.version(a.version) < updates.version(updates.BASE):
        args.error("Die Version darf nicht älter als der Starter sein.")
    key = Ed25519PrivateKey.from_private_bytes(a.key.read_bytes())
    if key.public_key().public_bytes_raw() != updates.PUBLIC:
        args.error("Falscher Signaturschlüssel.")
    a.out.mkdir(exist_ok=True, parents=True)
    for platform in ["windows-x86_64", "linux-x86_64"]:
        data = bundle(ROOT / "dist", a.version, platform, key)
        updates.verify(data, platform=platform)
        path = a.out / f"Schrittstadt-{a.version}-{platform}.ssupdate"
        with path.open("xb") as f:
            f.write(data)
        print(path)
