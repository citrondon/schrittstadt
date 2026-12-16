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
