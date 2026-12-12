// cordova-ios 8 projects no longer have a prefix header that imports UIKit for every file.
// Some plugins (cordova-plugin-printer, cordova-plugin-purchase) still rely on it and fail
// to compile, so add one to the generated Xcode project.
// Cordova runs this because it is listed as a <hook> in config.xml.
const fs = require('fs');
const path = require('path');

const PREFIX_HEADER = `#ifdef __OBJC__
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#endif
`;

// Only the app target has this setting, once for Debug and once for Release.
const BRIDGING_HEADER = /^([ \t]*)SWIFT_OBJC_BRIDGING_HEADER = .*;$/gm;

module.exports = function (ctx) {
    const iosRoot = path.join(ctx.opts.projectRoot, 'platforms', 'ios');
    const projectPath = path.join(iosRoot, 'App.xcodeproj', 'project.pbxproj');

    if (!fs.existsSync(projectPath)) {
        // cordova-ios 7 and older: the project already has its own prefix header.
        return;
    }

    const project = fs.readFileSync(projectPath, 'utf-8');
    if (project.includes('GCC_PREFIX_HEADER')) {
        return;
    }

    const updated = project.replace(BRIDGING_HEADER,
        (line, indent) => `${indent}GCC_PREFIX_HEADER = "$(SRCROOT)/App/Prefix.pch";\n${line}`);
    if (updated === project) {
        console.warn('[iOS Prefix Hook] App build settings not found; prefix header not added.');
        return;
    }

    fs.writeFileSync(path.join(iosRoot, 'App', 'Prefix.pch'), PREFIX_HEADER, 'utf-8');
    fs.writeFileSync(projectPath, updated, 'utf-8');
    console.log('[iOS Prefix Hook] Added prefix header for plugins');
};
