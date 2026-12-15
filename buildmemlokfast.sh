#!/bin/zsh

echo "Build Prep..."
buildincrement.sh

./androidbuildfast.sh

echo 'build'

cordova build android --release --buildConfig=build.json

cd  ./platforms/android/app/build/outputs/bundle/release/

open .


echo "Done."
