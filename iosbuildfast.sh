#bash
git pull
version=$(grep 'com.agilebuilders.memlokp' config.xml | cut -d '"' -f 6)
echo $version
myDate=$(date)
echo $myDate
cp www/config-template.js config1.js
sed "s/VERSION/$version/g" config1.js | sed "s/DATE/$myDate/g" > ./www/config.js
cat www/config.js
cordova clean ios
cordova prepare ios
#sed "s/memlok/memlok/" ./config.xml > ./config.xmll
#cp ./config.xmll config.xml
