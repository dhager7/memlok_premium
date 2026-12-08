# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

MemLok is a Bible-verse memorization app (picture flash cards + spaced review). It is a Cordova app for iOS and Android that also runs on the desktop under NW.js. All app code is in `www/`; the backend it calls is not in this repo.

## Commands

There is no bundler, linter or working test suite: `www/` is served as-is, and `www/test/test.js` is entirely commented out. Verify changes by running the app.

```sh
# Desktop dev run (NW.js SDK is gitignored, unpacked at the repo root)
cp www/config-dev.js www/config.js        # desktop: true, backend at http://127.0.0.1:8081
./nwjs-sdk-v0.94.0-osx-arm64/nwjs.app/Contents/MacOS/nwjs .

# iOS
./iosbuild.sh          # full: removes platform + plugins/, re-adds them, cordova prepare
./iosbuildfast.sh      # cordova clean + prepare only

# Android
./androidbuild.sh      # full: deletes platforms/android + plugins/, re-adds them
./androidbuildfast.sh  # cordova clean + prepare only
cordova build android                                        # debug APK
cordova build android --release --buildConfig=build.json     # signed release bundle
./installaab.sh        # install the release bundle on a device via bundletool/adb
```

Script hazards:

- `buildincrement.sh` (called by `buildmemlok.sh` and `buildmemlokfast.sh`) bumps `android-versionCode` in `config.xml`, then **pulls, commits and pushes**. Don't run these just to test a build.
- `iosbuild.sh`, `androidbuild.sh`, `mlprep` and `mlandprep` overwrite `www/config.js` from `config-template.js`, which points at the **production** servers. Re-copy `config-dev.js` afterwards.
- `cordova plugin add` lists live in `iosbuild.sh` and `androidbuild.sh` and differ by platform; a new plugin must be added there or the next full build drops it.
- Some older scripts contain hardcoded paths from another machine (`/Users/delmarhager/...`).

`www/config.js` and `package.json` are gitignored, so edits to them don't travel with a commit. The app version comes from `version` in the root `config.xml`; `www/config.xml` is a stale copy.

## Architecture

### Global scripts, order-dependent

No modules. `www/index.html` loads every file with plain `<script>` tags and everything is a global. Consequences:

- App scripts (`js/*`, `data/*`) load **before** jQuery, moment, Handlebars, etc. Top-level code in them cannot use `$`; only code called after `app.initialize()` (last line of `index.html`) can. lodash is the exception, loaded first.
- A function name defined in two files silently resolves to the last loaded (e.g. `shareWithFriends` is in both `utils.js` and `index.js`). Grep before adding or editing a function.
- A new JS file must be added to `index.html`. Some files in `js/` (`store.js`, `configReader.js`) are not loaded at all.

### Pages and navigation

`index.html` (~5,600 lines) holds all the markup: each screen is a `<section id="..." data-role="page">`, and dynamic parts are inline Handlebars templates (`<script id="*-template">`) rendered by the `js/render*.js` files. Shared Handlebars helpers are registered in `registerMySharedHandleBars()` in `utils.js`.

Navigate with `mlShowPage(id)` (`displayRoutines.js`). It runs page-specific setup and maintains `app.browserHistory`, the app's own back stack.

jQuery Mobile has been **removed** (jQuery is 3.8.0). `lib/mobile-compat.js` and `css/mobile-compat.css` shim only `$.mobile.changePage`/`back`, page events and page show/hide. Leftover jQM markup (`data-role="popup"`, `data-theme`, ...) gets no widget enhancement; use Bootstrap 4.5 and `BootstrapDialog` instead.

Naming conventions in markup: `js*` classes are event hooks, `jsEl*` classes are elements JS shows/hides/fills, and `HTML*` classes receive localized text from `data/properties.js` through `localizeHTMLReplace()`. User-facing strings belong in `properties.js`.

### Startup

`app` (the large object in `js/index.js`) is both controller and global state. `app.initialize` → `bindEvents` branches on `buildConfig.desktop`: NW.js uses window `load` and sets `app.os = 'win'` (even on a Mac); Cordova waits for `deviceready`. Both reach `receivedEvent` → `phase1` (server URLs, device layout, online check) → `phase2` (load prefs and license) → `finishInit`. Event handlers are mostly bound in `app.addEventHandlers`.

### State and sync

- `app.userPreferences` is the user's profile: settings, card buckets, today's cards. `writeUserProfile()` persists it to localStorage (`userPrefs`); `userVerses`, `userImages` and `machineLicense` are separate keys.
- `memlokServer` (`js/memlokserver.js`) wraps all backend `$.ajax` calls, callback style. Nearly all are guarded by `app.online === true` and **do nothing, calling no callback**, when offline.
- `memlokServer.syncToServer(prefs, cb)` pushes the profile. The `syncFromServer*CB` callbacks **replace** `app.userPreferences` wholesale with the server's copy, so don't hold references to it across a sync and don't expect unsynced local changes to survive.

### Verses and images

- `data/verses.js` (2 MB) defines `allVersesOrig`, the stock verses. `setupUpSearchArray()` rebuilds `allVerses` = stock + `userVerses`, with `sortedVerses` mapping verse id → index. Look verses up with `getVerseById(id)`.
- `bible_id` is a positional index into `mlConstants.versions` (1 KJV, 2 NASB, 3 NIV, 4 NKJV, 5 ESV, 6 NLT). Don't reorder that or `data/bibleTranslations.js`.
- Stock card art is `www/img/<picture_id>.webp`; `www/imga/` holds a parallel set with the same ids but different images (`imageSource` vs `imageSourcea` in `mldisplay.js`).
- Ids ≥ 1,000,000 are user-created verses/images. User images come from the server as base64 in `app.userImages`: PNG below 2,000,000, WebP from there up.

### Review rotation

Cards live in `app.userPreferences.verseBucket`: `daily`, `frequent`, `occasional`, `seldom`. The `*Random` arrays beside them track what has already been shown in the current cycle. The logic exists in two places: online, a new day's list comes from the server (`memlokServer.todayVerses`); offline, `getTodayVerses()` in `utils.js` computes it. Changes to rotation rules generally need matching backend changes. Seldom cards are a separate review flow (`getSeldomVerseList` in `index.js`, `app.showSeldom`).

# MemLok Development Instructions

## Application Architecture

- MemLok is a Bible memory system for iOS and Android.
- The mobile application uses Apache Cordova.
- The application uses JavaScript, jQuery, jQuery UI, Bootstrap, Handlebars, Lodash and Moment.js.
- The backend uses Node.js and MongoDB.

## Development Requirements

- Preserve existing application functionality.
- Do not introduce React, Angular, Vue or other frameworks without approval.
- Maintain compatibility with both Android and iOS.
- Follow existing JavaScript coding conventions.
- Reuse existing functions whenever practical.
- Do not modify generated Cordova platform files unless specifically requested.
- Do not upgrade dependencies without approval.
- Do not modify database schemas without approval.
- Never expose API keys, credentials or user information.

## Code Modification Process

- Analyze existing code before making changes.
- Explain proposed architectural changes before implementing them.
- Make small, focused changes.
- Avoid unnecessary refactoring.
- Identify potential compatibility problems.
- Test changes whenever possible.
- Summarize all modified files.
- Do not commit or push changes to GitHub without approval.