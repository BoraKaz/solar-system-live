#!/bin/bash
# Rebuild SolarSystemLive.apk from project/ (web assets in project/assets/www).
#
# Requirements: JDK (javac, 8+), Android SDK build-tools 35.0.0 and platform android-35.
#   SDK=/path/to/android-sdk ./build.sh
#
# Signing: the release keystore is NOT in this repository. Put it at
#   keystore/solarsystemlive.jks  with its password in  keystore/keystore-password.txt
# (alias: solarsystemlive), or point KS / KS_PASS_FILE / KS_ALIAS elsewhere.
# Without a keystore the script writes an unsigned, zipaligned APK instead.
set -e
SDK=${SDK:-$HOME/android-sdk}; BT=$SDK/build-tools/${BT_VERSION:-35.0.0}; AJ=$SDK/platforms/${PLATFORM:-android-35}/android.jar
ROOT=$(cd "$(dirname "$0")" && pwd); P=$ROOT/project; W=$ROOT/work
KS=${KS:-$ROOT/keystore/solarsystemlive.jks}; KS_PASS_FILE=${KS_PASS_FILE:-$ROOT/keystore/keystore-password.txt}; KS_ALIAS=${KS_ALIAS:-solarsystemlive}
rm -rf $W; mkdir -p $W/gen $W/classes $W/dex
$BT/aapt2 compile --dir $P/res -o $W/res.zip
$BT/aapt2 link -o $W/base.apk -I $AJ --manifest $P/AndroidManifest.xml -A $P/assets --java $W/gen --min-sdk-version 24 --target-sdk-version 35 $W/res.zip
javac -source 8 -target 8 -bootclasspath $AJ -d $W/classes $(find $P/src -name '*.java') 2>/dev/null
$BT/d8 --release --min-api 24 --lib $AJ --output $W/dex $(find $W/classes -name '*.class')
cd $W; cp base.apk unsigned.apk; (cd dex && zip -q ../unsigned.apk classes.dex)
$BT/zipalign -f -p 4 unsigned.apk aligned.apk
if [ -f "$KS" ] && [ -f "$KS_PASS_FILE" ]; then
  PW=$(cat "$KS_PASS_FILE")
  $BT/apksigner sign --ks "$KS" --ks-key-alias "$KS_ALIAS" --ks-pass pass:"$PW" --key-pass pass:"$PW" --out $ROOT/SolarSystemLive.apk aligned.apk
  $BT/apksigner verify $ROOT/SolarSystemLive.apk && echo "built $ROOT/SolarSystemLive.apk"
else
  cp aligned.apk $ROOT/SolarSystemLive-unsigned.apk
  echo "no keystore found; wrote unsigned $ROOT/SolarSystemLive-unsigned.apk"
fi
