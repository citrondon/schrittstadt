#!/usr/bin/env bash
set -euo pipefail
export PATH="$JAVA_HOME/bin:$PATH"
cd "$(dirname "$0")"
tools=${BUILD_TOOLS:-"${ANDROID_HOME:-}/build-tools/34.0.0"}
platform=${ANDROID_JAR:-"${ANDROID_HOME:-}/platforms/android-34/android.jar"}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
curl -fsSL https://repo.maven.apache.org/maven2/com/google/zxing/core/3.5.3/core-3.5.3.jar -o "$work/core.jar"
echo "8d8064c1636fdaef7189dd9055c7d59950a8940a12f2293956446ec3c109fd82  $work/core.jar" | sha256sum -c -
mkdir "$work/classes" "$work/generated"
"$tools/aapt2" compile --dir res -o "$work/ui.zip"
"$tools/aapt2" compile --dir ../wear/res -o "$work/icon.zip"
"$tools/aapt2" link --manifest AndroidManifest.xml -I "$platform" --custom-package de.schrittstadt --java "$work/generated" \
    -o "$work/base.apk" "$work/ui.zip" "$work/icon.zip"
"$JAVA_HOME/bin/javac" --release 11 -encoding UTF-8 -classpath "$platform:$work/core.jar" -d "$work/classes" Main.java Transfer.java live/*.java \
    "$work/generated/de/schrittstadt/R.java" ../wear/src/de/schrittstadt/{Walk,Journal,Buddy,Sender}.java
"$JAVA_HOME/bin/jar" cf "$work/classes.jar" -C "$work/classes" .
"$tools/d8" --min-api 34 --lib "$platform" --output "$work" "$work/classes.jar" "$work/core.jar"
"$JAVA_HOME/bin/jar" uf "$work/base.apk" -C "$work" classes.dex ZXING-LICENSE.txt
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
install -m 644 "$work/signed.apk" Schrittstadt-Import.apk
