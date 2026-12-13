#bash
rm -rf platforms/android
rm -rf plugins
version=$(grep 'com.agilebuilders.memlokp' config.xml | cut -d '"' -f 6)
echo $version
myDate=$(date)
echo $myDate
cp www/config-template.js config1.js
sed "s/VERSION/$version/g" config1.js | sed "s/DATE/$myDate/g" > ./www/config.js
cat www/config.js
cordova platform add android@15.0.0
cordova plugin add cordova-plugin-inappbrowser
cordova plugin add cordova-plugin-keyboard
cordova plugin add cordova-open-native-settings
cordova plugin add cordova-plugin-file
cordova plugin add cordova-plugin-camera
cordova plugin add cordova-plugin-tts-advanced
cordova plugin add https://github.com/simplifier-ag/cordova-plugin-speechrecognition.git#22753e5be47e63d9a0a1d917e3c0111bfa980d9d
#cordova plugin add cordova-plugin-printer
#cordova plugin add cordova-pdf-generator 
#cordova plugin add cordova-plugin-x-socialsharing-android12
cordova plugin add community-cordova-plugin-social-sharing
cordova plugin add cordova-plugin-file-opener2
#cordova plugin add cordova-plugin-local-notification-12
cordova plugin add cordova-plugin-local-notification
cordova plugin add cordova-plugin-purchase
cp build-extras.gradle platforms/android/app/build-extras.gradle
cp local.properties platforms/android/.
