#bash
git pull
cordova platform remove ios 
rm -rf plugins
version=$(grep 'com.agilebuilders.memlokp' config.xml | cut -d '"' -f 6)
echo $version
myDate=$(date)
echo $myDate
cp www/config-template.js config1.js
sed "s/VERSION/$version/g" config1.js | sed "s/DATE/$myDate/g" > ./www/config.js
cat www/config.js
#sed "s/memlokp/memlokp/" ./config.xml > ./config.xmll
#cp ./config.xmll ./config.xml
cordova plugin add cordova-plugin-inappbrowser
cordova plugin add cordova-plugin-device
cordova plugin add cordova-plugin-keyboard
cordova plugin add cordova-plugin-file
cordova plugin add cordova-plugin-x-socialsharing
cordova plugin add cordova-plugin-file-opener2
cordova plugin add cordova-plugin-camera
cordova plugin add cordova-plugin-tts-advanced
cordova plugin add https://github.com/simplifier-ag/cordova-plugin-speechrecognition.git#22753e5be47e63d9a0a1d917e3c0111bfa980d9d
cordova plugin add cordova-plugin-statusbar
cordova plugin add cordova-plugin-purchase
cordova plugin add cordova-pdf-generator
cordova plugin add cordova-plugin-screen-orientation
#cordova plugin add cordova-plugin-x-socialsharing-android12
#cordova plugin add cordova-plugin-local-notification-12
#cordova plugin add cordova-plugin-rawzor-local-notification
#cp local.properties platforms/android/.
cordova platform add ios@8.2.0
cordova prepare ios
#sed "s/memlok/memlok/" ./config.xml > ./config.xmll
#cp ./config.xmll config.xml
