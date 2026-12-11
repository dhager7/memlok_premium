#!/bin/zsh

echo "Build Prep..."
buildincrement.sh

./androidbuildfast.sh

echo 'build'

cordova build android --release --buildConfig=build.json

cd  /Users/delmarhager/dev3/memlok_premium/platforms/android/app/build/outputs/bundle/release/

open .


echo "Done."
