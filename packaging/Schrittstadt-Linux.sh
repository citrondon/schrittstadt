#!/bin/sh
# Starts the adjacent portable game even when FUSE mounts are unavailable.
set -eu
cd -- "$(dirname -- "$0")"
exec ./Schrittstadt-x86_64.AppImage --appimage-extract-and-run "$@"
