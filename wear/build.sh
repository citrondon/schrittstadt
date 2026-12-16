#!/usr/bin/env bash
set -euo pipefail
export PATH="$JAVA_HOME/bin:$PATH"
cd "$(dirname "$0")"
tools=${BUILD_TOOLS:-"${ANDROID_HOME:-}/build-tools/34.0.0"}
platform=${ANDROID_JAR:-"${ANDROID_HOME:-}/platforms/android-36/android.jar"}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/classes" "$work/generated"
"$tools/aapt2" compile --dir res -o "$work/res.zip"
"$tools/aapt2" link --manifest AndroidManifest.xml -I "$platform" --java "$work/generated" -o "$work/base.apk" "$work/res.zip"
"$JAVA_HOME/bin/javac" --release 11 -encoding UTF-8 -classpath "$platform" -d "$work/classes" \
    "$work"/generated/de/schrittstadt/R.java src/de/schrittstadt/*.java
"$JAVA_HOME/bin/jar" cf "$work/classes.jar" -C "$work/classes" .
"$tools/d8" --min-api 30 --lib "$platform" --output "$work" "$work/classes.jar"
"$JAVA_HOME/bin/jar" uf "$work/base.apk" -C "$work" classes.dex
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
signing="${XDG_DATA_HOME:-$HOME/.local/share}/schrittstadt/signing"
mkdir -p -m 700 "$signing"
umask 077
if [[ ! -e "$signing/key.p12" ]]; then
    openssl rand -hex 32 > "$signing/password"
    "$JAVA_HOME/bin/keytool" -genkeypair -alias schrittstadt -keyalg RSA -keysize 3072 -validity 10000 \
        -keystore "$signing/key.p12" -storepass:file "$signing/password" -dname "CN=Schrittstadt"
fi
"$tools/apksigner" sign --ks "$signing/key.p12" --ks-pass "file:$signing/password" \
    --v4-signing-enabled false --out "$work/signed.apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose "$work/signed.apk"
install -m 644 "$work/signed.apk" Schrittstadt.apk
