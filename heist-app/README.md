# Outguess apps (Android and iOS)

Capacitor 9.2.0 wrapper around `../heist/index.html`. Both apps show the same game file in the phone's own web view. Everything is bundled (three.js, the character models, and the Manrope and Cormorant Garamond fonts from `@fontsource`), so the apps need no internet at all.

Native plugins (installed here, used by the game when it runs in the app):

| Plugin | Used for |
|---|---|
| `@capacitor/app` | Pausing when the app goes to the background; the Android Back button closes the open panel, pauses, or goes back a menu (on the main menu it sends the app to the background instead of closing it) |
| `@capacitor/haptics` | Vibration on both platforms, including iPhone (the web vibration API does not exist on iOS) |
| `@capacitor/preferences` | A copy of every save (progress, guard memory, settings, discovered codes) in native storage, restored if the web view's storage is ever cleared |

The Claude guard planner needs the web server, so the apps use the built-in guard rules (the game is fully playable without it). Set `APP_API` in `heist/index.html` to a deployed `/api/guard` URL to turn it on in the apps.

First time on any computer: `npm install` in this folder.

## Android

Needs Android Studio, which brings the Android SDK. Works on Windows, macOS or Linux.

1. Run `npm run android`. This copies the game in, syncs it and opens Android Studio.
2. Build > Build App Bundle(s) / APK(s) > Build APK(s). The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.
3. Send the APK to testers. They allow "install unknown apps" for their file manager or browser, then tap the APK to install it.
4. Or plug in a phone with USB debugging on and press Run.

Minimum Android 8.0 (SDK 26), target SDK 37. Permissions: INTERNET, VIBRATE.

**Cloud build and test:** `.github/workflows/android.yml` builds the debug APK on every push to `main` (or from the Actions tab for any branch), then installs it on an Android 14 emulator (Pixel 6 profile), launches it, checks the game reaches its `OUTGUESS_READY` log line with no script errors, sends it to the background and back, presses Back, and checks it is still running. The APK, screenshots and the log are saved as artifacts.

## iOS

Needs a Mac with Xcode. Apple does not allow building iOS apps on Windows.

1. Copy or clone this whole folder to the Mac (with `../heist` next to it), then run `npm install`.
2. Run `npm run ios`. This copies the game in, syncs it and opens Xcode.
3. In Xcode, select the App target, open Signing & Capabilities and pick your Apple ID team.
4. Plug in an iPhone and press Run.
   - A free Apple ID can install the app on your own phone, but it must be reinstalled every 7 days.
   - TestFlight (sharing with testers) and the App Store need the paid Apple Developer Program.

Minimum iOS 16.4: older versions cannot load the game's import map. Haptics come from the Haptics plugin. Portrait and both landscape orientations on iPhone; all four on iPad.

**Cloud build and test:** `.github/workflows/ios.yml` builds the app for the iPhone simulator on a macOS runner (no signing), installs it on a simulated iPhone, launches it and checks it reaches `OUTGUESS_READY` with no script errors. A screenshot and the console log are saved. A signed build for a real iPhone still needs Xcode and an Apple ID, as above.

The Capacitor CLI needs Node 24 or newer. Running `npm run sync:ios` on Windows fails at the last step, "symlink EPERM". That step makes links to the iOS libraries, and Windows blocks it unless Developer Mode is on. It does not matter, because the step reruns on the Mac.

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
| `npm run web` | rebuild `www/` from `../heist` (bundles three.js 0.187.0 and the fonts) |
| `npm run sync` | rebuild `www/` and copy it into the Android project |
| `npm run android` | sync and open Android Studio |
| `npm run sync:ios` | rebuild `www/` and copy it into the iOS project |
| `npm run ios` | sync and open Xcode (Mac only) |

## App details

- **App id:** `com.mesa.outguess`, name "Outguess", on both platforms.
- **Icons and splash:** the Outguess gem on #120d1c.
  - Android: `android/app/src/main/res/mipmap-*` and `drawable*/splash.png`.
  - iOS: `ios/App/App/Assets.xcassets`. The 1024 px icon has no transparency, as the App Store requires.
