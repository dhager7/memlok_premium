cd  ./platforms/android/app/build/outputs/bundle/release/
rm -rf extracted_apks app.apks
java -jar ~/android/bundletool.jar build-apks  --bundle=app-release.aab  --output=app.apks   --mode=universal
mkdir extracted_apks
unzip app.apks -d extracted_apks
#adb uninstall com.agilebuilders.memlokp
adb install extracted_apks/universal.apk
