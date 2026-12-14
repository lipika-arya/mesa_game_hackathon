# Outguess apps (Android and iOS)

Capacitor 9.2.0 wrapper around `../heist/index.html`. Both apps show the same game file. three.js is bundled, so the game runs offline. Only the Fredoka font loads from the web, and it falls back to a system font.

First time on any computer: `npm install` in this folder.

## Android

Needs Android Studio, which brings the Android SDK. Works on Windows, macOS or Linux.

1. Run `npm run android`. This copies the game in, syncs it and opens Android Studio.
2. Build > Build App Bundle(s) / APK(s) > Build APK(s). The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.
3. Send the APK to testers. They allow "install unknown apps" for their file manager or browser, then tap the APK to install it.
4. Or plug in a phone with USB debugging on and press Run.

Minimum Android 8.0 (SDK 26). Permissions: INTERNET, VIBRATE.

## iOS

Needs a Mac with Xcode. Apple does not allow building iOS apps on Windows.

1. Copy or clone this whole folder to the Mac (with `../heist` next to it), then run `npm install`.
2. Run `npm run ios`. This copies the game in, syncs it and opens Xcode.
3. In Xcode, select the App target, open Signing & Capabilities and pick your Apple ID team.
4. Plug in an iPhone and press Run.
   - A free Apple ID can install the app on your own phone, but it must be reinstalled every 7 days.
   - TestFlight (sharing with testers) and the App Store need the paid Apple Developer Program.

Minimum iOS 16.4: older versions cannot load the game's import map. iPhones have no web vibration, so haptics are off on iOS.

Running `npm run sync:ios` on Windows fails at the last step, "symlink EPERM". That step makes links to the iOS libraries, and Windows blocks it unless Developer Mode is on. It does not matter, because the step reruns on the Mac.

## After editing the game

1. Edit `../heist/index.html`.
2. Run `npm run sync` (Android) or `npm run sync:ios` (iOS).
3. Rebuild in Android Studio or Xcode.

Never edit these folders, because every sync overwrites them:
- `www/`
- `android/app/src/main/assets/public/`
- `ios/App/App/public/`

## Scripts

| Script | Does |
|---|---|
| `npm run web` | rebuild `www/` from `../heist` (bundles three.js 0.187.0) |
| `npm run sync` | rebuild `www/` and copy it into the Android project |
| `npm run android` | sync and open Android Studio |
| `npm run sync:ios` | rebuild `www/` and copy it into the iOS project |
| `npm run ios` | sync and open Xcode (Mac only) |

## App details

- **App id:** `com.mesa.outguess`, name "Outguess", on both platforms.
- **Icons and splash:** the Outguess gem on #120d1c.
  - Android: `android/app/src/main/res/mipmap-*` and `drawable*/splash.png`.
  - iOS: `ios/App/App/Assets.xcassets`. The 1024 px icon has no transparency, as the App Store requires.
