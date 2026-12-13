// cordova-plugin-speechrecognition was written for cordova-ios 7, where creating a
// CDVPluginResult could return nil. In cordova-ios 8 it cannot, and Swift refuses to
// compile the plugin's "pluginResult?." calls, so drop the question mark.
// Cordova runs this because it is listed as a <hook> in config.xml.
const fs = require('fs');
const path = require('path');

module.exports = function (ctx) {
    // This folder only exists with cordova-ios 8 and newer.
    const source = path.join(ctx.opts.projectRoot, 'platforms', 'ios', 'App', 'Plugins',
        'cordova-plugin-speechrecognition', 'SpeechRecognition.swift');

    if (!fs.existsSync(source)) {
        return;
    }

    const code = fs.readFileSync(source, 'utf-8');
    const updated = code.replace(/pluginResult\?\.setKeepCallbackAs/g, 'pluginResult.setKeepCallbackAs');
    if (updated !== code) {
        fs.writeFileSync(source, updated, 'utf-8');
        console.log('[iOS Speech Hook] Patched speech recognition plugin');
    }
};
