# Jyotish Pro (`v1.1.78`) — Standalone Mobile App Developer Guide (Android & iOS)

This guide explains how to package **Jyotish Pro** as an installable standalone mobile app (**Android APK/AAB** and **iOS IPA/TestFlight**) using **Capacitor**, as an **additional target** alongside Web, Server, PWA, and Electron Desktop—without duplicating UI code or disturbing existing desktop/server builds.

---

## 1. Architecture: One Codebase, Five Targets

```text
                        ┌────────────────────────────────────┐
                        │  React + Vite + Tailwind (src/)    │
                        │        Builds to → dist/           │
                        └─────────────────┬──────────────────┘
              ┌─────────────┬─────────────┼─────────────┬─────────────┐
              ▼             ▼             ▼             ▼             ▼
         Web / Server      PWA        Electron       Android         iOS
        (Express + SSR)  (Browser)   (Desktop App)  (Capacitor)   (Capacitor)
        Uses /api/...   Uses /api/  Uses local IPC  Uses VITE_API Uses VITE_API
                                    + local Express _BASE_URL     _BASE_URL
```

### Why Capacitor (and NOT a rewrite)?
- **Zero code duplication:** Exact same `dist/` UI runs on Web, PWA, Electron, Android, and iOS.
- **Zero impact on Electron / Server:** Capacitor packages are installed as optional `devDependencies` (not bundled inside Electron or server runtime).
- **Important architectural rule (`sweph`):** The exact Swiss Ephemeris (`sweph`) backend is a **Node.js native C++ addon**. It **cannot** run directly inside an Android/iOS WebView. Therefore:
  - **Primary Live Transit Clock (`LiveTransitTimeline.jsx`)** runs **100% locally / offline** inside the mobile app (pure-JS Lahiri ephemeris with BCE/CE support, outer planets, and live green trend graph).
  - **Exact Birth Charts, KP, Dasha, Matchmaking & AI** call your hosted Jyotish Pro Express server via `VITE_API_BASE_URL` (set in `.env.production.local`).

---

## 2. Quick Comparison: PWA vs. Capacitor Mobile App

| Feature | PWA (Already Supported) | Capacitor Standalone App |
| :--- | :--- | :--- |
| Installation | Browser "Add to Home Screen" | Native `.apk` / Play Store `.aab` / App Store `.ipa` |
| Store Distribution | No (web link only) | Yes (Google Play & Apple App Store) |
| Build Complexity | Zero | Low (one-time Capacitor setup) |
| Code Duplication | None | None (shares `dist/`) |
| Offline Primary Transit Wheel | Yes | Yes |
| Exact Charts / KP / Dasha | Calls server `/api/...` | Calls server `VITE_API_BASE_URL/api/...` |

---

## 3. Prerequisites

- **Node.js**: `>= 22.12.0` (same as desktop/server)
- **Hosted Backend URL**: A running HTTPS instance of `server/server.js` (e.g., `https://api.yourdomain.com`)
- **For Android**:
  - [Android Studio](https://developer.android.com/studio) (latest stable)
  - **JDK 21** (required for Capacitor + Gradle 8.14+; bundled as `jbr-21` in latest Android Studio, or JDK 17 for older Capacitor 5/6)
  - Android SDK Platform 34+ & Build-Tools
- **For iOS (macOS only)**:
  - Xcode 15+ from the Mac App Store
  - CocoaPods (`sudo gem install cocoapods`)
  - Apple Developer account (required for physical device / TestFlight / App Store)

---

## 4. Step-by-Step Setup (One-Time)

### Step 1: Install Capacitor Packages
Run inside the project root (`astro-pro 2`):

```bash
npm install -D @capacitor/core @capacitor/cli
npm install -D @capacitor/android @capacitor/ios
```

*(Note: `capacitor.config.json` is already included and configured for `appId: "com.shibaji.jyotish"`, `appName: "Jyotish Pro"`, and `webDir: "dist"`.)*

### Step 2: Configure Mobile API Base URL
Copy `.env.mobile.example` to `.env.production.local` **only when building for mobile**:

```bash
cp .env.mobile.example .env.production.local
```

Edit `.env.production.local`:
```env
VITE_API_BASE_URL=https://your-live-jyotish-server.com
```

> **Important:** Remove or rename `.env.production.local` before running `npm run dist` (Electron) or `npm run start:web` (self-hosted server) so desktop/web builds continue using relative `/api/...` paths.

### Step 3: Initialize Native Projects (One-Time)
```bash
npm run build
npx cap add android
npx cap add ios     # macOS only
```

---

## 5. Building & Updating the Mobile App

Whenever you update React UI code (`src/`), sync the fresh `dist/` bundle into the mobile wrappers using the built-in scripts:

```bash
# Build web bundle & copy to Android/iOS projects
npm run mobile:sync

# Open Android Studio to run/build APK or AAB
npm run mobile:android

# Open Xcode (macOS only) to run/archive IPA
npm run mobile:ios
```

### Android Release Build (APK / Play Store AAB)
1. Run `npm run mobile:sync` then `npm run mobile:android`.
2. In Android Studio: **Build → Build Bundle(s) / APK(s)**:
   - Choose **Build APK(s)** for direct sideloading/testing.
   - Choose **Build Bundle(s)** for Google Play Store upload (`.aab`).
3. Keep your signing keystore file (`.jks`) **outside Git** and backed up securely.

### iOS Release Build (TestFlight / App Store)
1. Run `npm run mobile:sync` then `npm run mobile:ios`.
2. In Xcode, select **Signing & Capabilities** → choose your Apple Developer Team.
3. Choose **Product → Archive** → **Distribute App → TestFlight / App Store Connect**.

---

## 6. Troubleshooting Matrix (Why, When & Exact Solution)

| # | Symptom / Problem | Why & When It Happens | Exact Solution |
| :- | :--- | :--- | :--- |
| 1 | **`Cannot find module 'sweph'`** in mobile build | Attempting to bundle `server/` or `sweph` C++ addon into Android/iOS WebView. | Never include `server/` in `webDir`. Capacitor only wraps `dist/`. Host `server/server.js` on a Node server/VPS and connect via `VITE_API_BASE_URL`. |
| 2 | **API calls return `404` or fail** on device | `VITE_API_BASE_URL` was not set before `npm run build`, so the app calls `https://localhost/api/...` inside the WebView. | Create `.env.production.local` with your HTTPS server URL, then re-run `npm run mobile:sync`. |
| 3 | **CORS error** in Android/iOS Logcat / Console | Hosted Express server rejects requests from origin `https://localhost` (Android) or `capacitor://localhost` (iOS). | Enable CORS on your deployed reverse proxy / Express server for `https://localhost` and `capacitor://localhost` (plus your web domain). |
| 4 | **`ERR_CLEARTEXT_NOT_PERMITTED`** on Android | Calling an `http://` (non-HTTPS) local test IP from Android 9+. | Use **HTTPS** in production. For local LAN testing only, temporarily set `android:usesCleartextTraffic="true"` in `android/app/src/main/AndroidManifest.xml` and remove before release. |
| 5 | **Gradle / Java version error** in Android Studio | System `JAVA_HOME` points to JDK 8/11 or JDK 22+, while Capacitor Android requires JDK 17. | In Android Studio go to **Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK** and select **jbr-17 (JDK 17)**. |
| 6 | **UI changes don't appear** in APK/iOS app | Forgot to rebuild `dist/` and sync into the native folder before pressing Run. | Always run `npm run mobile:sync` after changing `src/` files. |
| 7 | **Electron or Web build calls remote URL** accidentally | `.env.production.local` (with `VITE_API_BASE_URL`) was left in the project root during a desktop/web build. | Delete/rename `.env.production.local` before running `npm run dist` or `npm run start:web`. Better: pass it inline only for mobile builds: `VITE_API_BASE_URL=https://api.yourdomain.com npm run mobile:sync`. |
| 8 | **Old cached UI stuck in WebView** | PWA Service Worker cached an older `index.html` / JS bundle inside Capacitor. | Uninstall & reinstall during dev, or bump `version` in `package.json` and clear app storage in device settings. Avoid aggressive SW caching inside native WebView origins (`capacitor://` / `localhost`). |
| 9 | **Notch / Status bar overlaps header** on iPhone/Android | Missing safe-area viewport inset handling on edge-to-edge screens. | Ensure `viewport-fit=cover` is in `index.html` and `contentInset: "automatic"` remains in `capacitor.config.json`. Add `env(safe-area-inset-top)` padding only if needed. |
| 10 | **Hardware back button closes app immediately** on Android | Capacitor WebView does not map Android back button to browser history automatically unless configured. | Optionally install `@capacitor/app` and add a lightweight listener calling `window.history.back()` when history exists, otherwise `App.exitApp()`. |
| 11 | **iOS CocoaPods install fails** | Outdated Ruby/Pods repo on macOS. | Run `cd ios/App && pod repo update && pod install` and retry `npx cap sync ios`. |
| 12 | **Version mismatch** between app & Play Store / App Store | `package.json` bumped, but native build numbers weren't incremented. | Update `versionName`/`versionCode` in `android/app/build.gradle` and `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` in Xcode to match `package.json` (`1.1.78`). |

---

## 7. Recommended Clean Build Workflow (Zero Side Effects)

To keep **Web, Server, PWA, Electron, and Mobile** completely independent with **zero** `.env` mistakes:

```bash
# 1. Electron Desktop (local /api + local IPC)
npm run dist

# 2. Web / Self-hosted Server + PWA (relative /api)
npm run start:web

# 3. Standalone Mobile (explicit inline API URL, zero leftover .env file)
VITE_API_BASE_URL=https://api.yourdomain.com npm run mobile:sync
npm run mobile:android   # or: npm run mobile:ios
```

This keeps your codebase simple, clean, fast to install, and 100% maintainable across all five platforms.

---

## 8. System-Wise Installation & Deployment Quick-Fix Playbook

Use this section as a fast lookup whenever a build, installation, signing, or deployment bug appears across **Android Studio**, **iOS/Xcode**, **Windows/macOS/Linux**, or **Runtime/WebView**.

### 8.1 Android Studio & Gradle Build Fixes

| Symptom / Error | Cause | Quick Fix |
| :--- | :--- | :--- |
| **`Could not install Gradle distribution ... SocketTimeoutException: Connect timed out`** (e.g., `gradle-8.14.3-all.zip`) | Network/firewall/ISP blocks or times out reaching `services.gradle.org` inside Android Studio. | **Best fix:** Download the zip in a browser/hotspot, then point `android/gradle/wrapper/gradle-wrapper.properties` to `distributionUrl=file\:///path/to/Downloads/gradle-8.14.3-all.zip` and run **Sync Project with Gradle Files**. **Alternative:** Switch `-all.zip` to smaller `-bin.zip` and add `networkTimeout=120000`. Disable proxy under **Settings → HTTP Proxy → No proxy**. |
| **`error: invalid source release: 21`** (`:capacitor-android:compileDebugJavaWithJavac`) | Installed Capacitor/Gradle 8.14.3 targets **Java 21**, while Android Studio or terminal `JAVA_HOME` is using **JDK 17** or older. | **Best fix:** Switch Gradle JDK to **JDK 21 (`jbr-21`)** in **Android Studio → Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK**. On macOS terminal: `brew install openjdk@21 && export JAVA_HOME=$(/usr/libexec/java_home -v 21) && cd android && ./gradlew assembleDebug`. *(Verify with `java -version` → `21.x`.)* |
| **`Unsupported class file major version` / JDK mismatch** | System `JAVA_HOME` uses an incompatible JDK version. | Match **Gradle JDK** in Android Studio to your Capacitor version (**JDK 21** for Capacitor 7+ / Gradle 8.14+, **JDK 17** for older Capacitor 5/6). Verify in terminal with `java -version`. |
| **`SDK location not found. Define location with an ANDROID_SDK_ROOT`** | Missing `android/local.properties` (common on fresh clones or CI). | Create `android/local.properties` with `sdk.dir=/Users/<user>/Library/Android/sdk` (macOS), `sdk.dir=C\:\\Users\\<user>\\AppData\\Local\\Android\\Sdk` (Windows), or `sdk.dir=/home/<user>/Android/Sdk` (Linux). |
| **`Failed to find Build Tools revision` / `compileSdk` mismatch** | Android Studio lacks the SDK version referenced in `android/variables.gradle`. | Open **Tools → SDK Manager** and install the exact **SDK Platform** and **Build-Tools** version listed in `android/variables.gradle` (e.g., API 34/35). |
| **Corrupted Gradle cache / unexplained plugin failures** | Interrupted download left a half-extracted cache. | Run `cd android && ./gradlew --stop`, delete `~/.gradle/wrapper/dists/gradle-*` (or `~/.gradle/caches`), and re-sync. |
| **`OutOfMemoryError: Metaspace` / Daemon crash** | Default JVM heap too small during release minify. | In `android/gradle.properties`, set `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8`. |
| **Slow or blocked Maven downloads over IPv6** | Broken ISP IPv6 route on Java networking stack. | Pass `-Djava.net.preferIPv4Stack=true` inside `org.gradle.jvmargs` in `android/gradle.properties`. |

### 8.2 Android APK/AAB Installation & Play Store Deployment Fixes

| Symptom / Error | Cause | Quick Fix |
| :--- | :--- | :--- |
| **`INSTALL_FAILED_UPDATE_INCOMPATIBLE`** | Previously installed APK was signed with a different keystore (e.g., debug vs. release). | Uninstall the old app from the phone (`adb uninstall com.shibaji.jyotish`) and install the new APK. |
| **`INSTALL_PARSE_FAILED_NO_CERTIFICATES`** | Release APK is unsigned. | Build via Android Studio **Build → Generate Signed Bundle / APK**, or configure `signingConfigs` in `android/app/build.gradle`. |
| **`INSTALL_FAILED_USER_RESTRICTED` / Blocked install** | USB install disabled or "Install unknown apps" off. | Enable **Developer Options → Install via USB** (Xiaomi/MIUI/Oppo/Vivo also need USB Debugging Security Settings), or allow your file manager under **Install unknown apps**. |
| **`INSTALL_FAILED_INSUFFICIENT_STORAGE`** | Device lacks free space for unpacking APK + WebView data. | Free at least 300–500 MB on the phone and retry installation. |
| **Play Console: `Version code X has already been used`** | `versionCode` in `android/app/build.gradle` was not incremented. | Increment `versionCode` by `+1` and update `versionName` to match `package.json` (`1.1.49`). |
| **Play Console: `You uploaded an APK or Android App Bundle which was signed with a different key`** | Wrong `.jks` keystore used for update. | Always use the exact original upload keystore. If lost on Play App Signing, request an upload key reset inside Play Console. |
| **Release crash only after enabling R8/ProGuard** | Minifier stripped Capacitor bridge classes. | Keep Capacitor rules intact in `android/app/proguard-rules.pro` (`-keep class com.getcapacitor.** { *; }`) or test with `minifyEnabled false` first. |

### 8.3 iOS / Xcode / CocoaPods & App Store Deployment Fixes

| Symptom / Error | Cause | Quick Fix |
| :--- | :--- | :--- |
| **`pod install` fails / CDN or SSL error** | Outdated CocoaPods repo or system Ruby issue on macOS. | Run `cd ios/App && pod repo update && pod install`. Prefer Homebrew CocoaPods (`brew install cocoapods`). |
| **`Building for iOS Simulator, but linking in dylib built for iOS` / `arm64` error** | Old pods or Rosetta/Apple Silicon architecture mismatch. | Run `npx cap sync ios`, clean derived data (`rm -rf ~/Library/Developer/Xcode/DerivedData`), and open `ios/App/App.xcworkspace` (never `.xcodeproj`). |
| **`No profiles for 'com.shibaji.jyotish' were found` / Signing error** | Apple Developer Team not selected or bundle ID collision. | In Xcode → Target **App** → **Signing & Capabilities**, check **Automatically manage signing**, select your Team, and ensure a unique Bundle Identifier. |
| **TestFlight / App Store: `This bundle is invalid / CFBundleVersion already exists`** | Build number wasn't bumped after last upload. | Increment `CURRENT_PROJECT_VERSION` (`Build`) and match `MARKETING_VERSION` (`Version`) to `package.json` (`1.1.49`). |
| **App Store rejection: Missing icon / Privacy description** | Required app icon sizes or permission strings missing in `Info.plist`. | Verify all icon sizes in `ios/App/App/Assets.xcassets/AppIcon.appiconset` and add only the `NS*UsageDescription` keys your plugins actually use. |
| **White screen on iOS launch** | `dist/` wasn't synced or JS threw a fatal error before mount. | Run `npm run mobile:sync`, open Safari **Develop → Simulator/iPhone** to inspect WebView console errors immediately. |

### 8.4 Host OS-Specific Fixes (Windows / macOS / Linux)

| OS | Common Issue | Quick Fix |
| :--- | :--- | :--- |
| **Windows** | `Filename longer than 260 characters` during Gradle/node build | Enable Git long paths (`git config --system core.longpaths true`), keep project in a short path like `C:\dev\jyotish`, and enable Windows LongPathsEnabled policy. |
| **Windows** | Antivirus / Defender locks `app-debug.apk` or slows Gradle | Add project folder and `%USERPROFILE%\.gradle` to Defender exclusions. |
| **macOS / Linux** | `Permission denied: ./gradlew` | Run `chmod +x android/gradlew` once. |
| **macOS / Linux** | `adb: command not found` | Add Android platform-tools to PATH: `export PATH="$PATH:$HOME/Library/Android/sdk/platform-tools"` (macOS) or `$HOME/Android/Sdk/platform-tools` (Linux). |
| **All OS** | Wrong Node version (`< 22.12.0`) breaks Vite/Capacitor CLI | Use `nvm use 22` (check with `node -v`). |

### 8.5 Runtime, Networking, Offline & UI Fixes

| Symptom | Cause | Quick Fix |
| :--- | :--- | :--- |
| **False `ইন্টারনেট কানেকশন নেই` (No internet) popup even when online** | Unreliable `navigator.onLine` returning `false` in WebView/Electron/VPN. | Fixed in **`v1.1.47`**: `src/context/AppContext.jsx` always attempts at least one live fetch first and probes `/api/horoscope` before marking offline. |
| **API works on desktop/web but fails in mobile APK/IPA** | Missing `VITE_API_BASE_URL` or CORS blocked origins. | Build mobile using `VITE_API_BASE_URL=https://api.yourdomain.com npm run mobile:sync` and allow CORS origins `https://localhost` (Android) and `capacitor://localhost` (iOS) on your Express server. |
| **`ERR_CLEARTEXT_NOT_PERMITTED` on Android** | Calling `http://` LAN IP during local testing. | Use HTTPS in production; for temporary local testing only, add `android:usesCleartextTraffic="true"` in `AndroidManifest.xml` (remove before release). |
| **UI horizontal overflow on small phones** | Flex/grid missing `min-w-0` or fixed-width columns inside Birth Details form. | Fixed in **`v1.1.45`**: `Sidebar.jsx`, `PlaceSearchField.jsx`, `App.jsx` (`overflow-x-hidden`, `grid-cols-1`), and `LiveTransitTimeline.jsx` stack cleanly on mobile screens. |
| **Old UI stuck after installing update** | Stale PWA Service Worker cache inside WebView. | Bump app version, clear WebView storage/app data, or uninstall & reinstall during testing. |

---

## 9. 10-Point Pre-Deployment Checklist

1. Confirm `package.json`, `src/config/appMeta.js`, `android/app/build.gradle` (`versionName`/`versionCode`), and Xcode (`MARKETING_VERSION`/`CURRENT_PROJECT_VERSION`) match.
2. Confirm **no leftover `.env.production.local`** affects desktop/web builds (prefer passing `VITE_API_BASE_URL` inline).
3. Verify hosted Express server is reachable over **HTTPS** with CORS allowing `https://localhost` and `capacitor://localhost`.
4. Confirm `npm run build` succeeds with zero errors before `npx cap sync`.
5. Test **Offline Primary Live Transit Clock** (airplane mode) — wheel, BCE/CE jump, outer planets, KP toggle, and green graph must work offline.
6. Test **Birth Details form** on a narrow phone viewport (`<= 360px`) — zero horizontal overflow or clipped Search button.
7. Test **EN / BN / HI** language switching end-to-end (zero Bengali/Hindi leaks in English mode).
8. Confirm `android:usesCleartextTraffic` is **false/removed** before Play Store upload.
9. Back up your Android upload `.jks` keystore and passwords securely outside Git.
10. Run a quick smoke test on a physical Android/iOS device before releasing to Play Store / TestFlight.

---

## 10. Custom Mobile App Icon & Splash Screen

Pre-generated source assets from `build/icon.png` are ready inside `assets/`:
- `assets/icon-only.png` (`1024×1024` RGB — main app icon)
- `assets/icon-foreground.png` (`1024×1024` RGBA — Android adaptive foreground, 66% safe-zone padded)
- `assets/icon-background.png` (`1024×1024` RGB — `#1d160b` dark saffron background)
- `assets/splash.png` (`2732×2732` RGB — light parchment splash `#fbf5e6`)
- `assets/splash-dark.png` (`2732×2732` RGB — dark `#1d160b` splash)

### Generate Native Android & iOS Icons (One Command)
After running `npx cap add android` (and/or `npx cap add ios`):

```bash
npm install -D @capacitor/assets
npm run mobile:assets
npm run mobile:sync
```

This automatically populates all Android `mipmap-*` adaptive icons, Play Store icons, iOS `AppIcon.appiconset`, and splash screens. To change the logo later, replace the files in `assets/` and re-run `npm run mobile:assets`.

---

## 11. Mobile Auto-Update via GitHub Releases (`v1.1.53+`)

Unlike Electron Desktop (`electron-updater`), Android and iOS security policies do **not** allow silent background APK/IPA replacement. Instead, **Jyotish Pro `v1.1.53`** implements an **automatic GitHub Releases checker** directly inside `UpdateBanner` (`src/App.jsx`):

### How It Works Automatically
1. When the mobile app opens (`!window.desktop`), it silently queries:
   `https://api.github.com/repos/imshibaji/jyotish-pro/releases/latest`
2. It compares the release tag (`vX.Y.Z`) against `APP_META.version`.
3. If a newer version is published on GitHub, the bottom-right **`UpdateBanner`** pops up automatically.
4. Tapping **Download & Install** opens the direct **`.apk` asset URL** (if attached to the release) or the GitHub Release page so the user can install the update in one tap.

### How to Publish an Auto-Update Release
1. Bump version in `package.json`, `src/config/appMeta.js`, and Android `build.gradle`.
2. Build signed `app-release.apk` (Android Studio → **Build → Generate Signed Bundle / APK**).
3. Create a GitHub Release tagged `v1.1.54` (matching `package.json`) and attach **`app-release.apk`** as a release asset.
4. Existing mobile users automatically see the update banner the next time they open the app online.

> **Optional OTA UI Updates (no APK rebuild):** For pure React/CSS changes without native plugin updates, you can optionally integrate **Capgo (`@capgo/capacitor-updater`)** to push live JS bundles over the air (note: Google Play & Apple App Store guidelines allow JS/HTML/CSS OTA updates that don't fundamentally alter app behavior).

---

## 12. GitHub Actions Cloud Build (Android & iOS)

A ready-to-use cloud build workflow is included at **`.github/workflows/mobile-release.yml`**.

### What It Builds Automatically
- **Android (`ubuntu-latest`)**: Installs Node 22 + Java 21 + Android SDK, runs `npm run build` + `npx cap sync android` + `npm run mobile:assets`, builds `app-debug.apk`, uploads it as an Actions Artifact, and **attaches it automatically to the GitHub Release** on every `v*` tag push (so the `v1.1.53` mobile auto-update banner picks it up immediately!).
- **iOS (`macos-latest`)**: Installs Node 22 + Capacitor iOS, syncs `dist/` and `assets/`, builds an **unsigned** `App.app` Simulator bundle (`CODE_SIGNING_ALLOWED=NO`), and uploads `jyotish-pro-ios-simulator.zip` as an artifact. *(Physical iPhone / TestFlight / App Store `.ipa` requires your Apple Developer signing certificates & provisioning profile configured as GitHub Secrets.)*

### How to Trigger
0. **Automatic on `main` Push:** Every push to the `main` branch automatically builds fresh Android APK and iOS Simulator artifacts under **Actions**.
1. **Manual Run:** Go to **GitHub → Actions → Build Mobile Apps (Android & iOS) → Run workflow** (optionally enter your hosted HTTPS `api_base_url`).
2. **Automatic Release on Tag Push:**
   ```bash
   git tag v1.1.54
   git push origin v1.1.54
   ```
3. **Optional GitHub Repository Secret:**
   - Go to **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `VITE_API_BASE_URL` → Value: `https://your-live-jyotish-server.com`
---

## 13. Installing & Distributing on iPad / iPhone (Without Public App Store)

> **Important Note on CI Artifact:** The `jyotish-pro-ios-simulator.zip` produced by GitHub Actions is built with `-sdk iphonesimulator` and `CODE_SIGNING_ALLOWED=NO`. It runs **only inside the macOS Xcode Simulator** and **cannot be installed directly on a physical iPad or iPhone**.

Use any of the four options below to install Jyotish Pro on a real iPad/iPhone without publishing publicly to the App Store:

| Option | Apple Developer Account | Expiry / Renewal | Best For |
| --- | --- | --- | --- |
| **1. Mac + Xcode (USB)** | Free Apple ID (or Paid \$99/yr) | 7 days (Free) / 1 year (Paid) | Fastest direct install on your own iPad |
| **2. AltStore / Sideloadly (`.ipa`)** | Free Apple ID | 7 days (AltStore auto-refreshes on same Wi-Fi) | Installing from Windows or Mac without Xcode |
| **3. Ad Hoc / TestFlight (`.ipa`)** | Paid Apple Developer (\$99/yr) | 1 year (Ad Hoc) / 90 days per build (TestFlight) | Sharing with up to 100 devices (Ad Hoc) or private link + auto-updates (TestFlight) |
| **4. Safari PWA (Add to Home Screen)** | None needed | Never expires | Instant full-screen app with automatic web updates |

### Option 1: Direct Install via Mac + Xcode (Free & Fastest)
1. Build and open the iOS project on your Mac:
   ```bash
   npm run build && npx cap sync ios && npx cap open ios
   ```
2. Connect your iPad via USB and tap **Trust This Computer** on the iPad.
3. In Xcode: select the **App** target → **Signing & Capabilities** → enable **Automatically manage signing** → select your **Apple ID (Personal Team)**.
4. Select your connected **iPad** as the run destination and click **Run (▶)**.
5. On the iPad (first time only):
   - Enable **Settings → Privacy & Security → Developer Mode** (the iPad will restart).
   - Open **Settings → General → VPN & Device Management** and tap **Trust** on your Apple ID profile.
6. *Note:* Builds signed with a free Apple ID expire after **7 days**; reconnect and click **Run (▶)** in Xcode to refresh.

### Option 2: Sideload an `.ipa` with AltStore or Sideloadly (Windows / Mac)
1. Export an `iphoneos` `.ipa` archive (from Xcode: **Product → Archive → Distribute App → Debugging/Custom**, or via CI with signing certificates).
2. Install **AltStore** or **Sideloadly** on your computer and connect your iPad.
3. Load the `.ipa` and sign it with your Apple ID.
4. AltStore can automatically refresh the 7-day signature over the same Wi-Fi network.

### Option 3: Private Distribution via TestFlight or Ad Hoc (Paid Apple Developer — \$99/yr)
- **Ad Hoc:** Register up to **100** iPad/iPhone UDIDs in your Apple Developer portal, build a signed Ad Hoc `.ipa` valid for **1 year**, and install via Finder, Apple Configurator, or an OTA manifest link.
- **TestFlight (Private):** Upload your signed build to App Store Connect **without** submitting it to the public App Store. Invite testers via link or email—they receive **one-tap updates** directly through TestFlight.
- **CI/CD Automation:** Store your Apple signing certificate (`.p12`), certificate password, and provisioning profile (`.mobileprovision`) as **GitHub Actions Secrets** to produce signed `.ipa` files automatically in the cloud.

### Option 4: Instant Zero-Certificate Install (iPad Safari PWA)
1. Host the Jyotish Pro web app on HTTPS.
2. Open the URL in **Safari** on your iPad.
3. Tap **Share → Add to Home Screen**.
4. Launches full-screen with your app icon and receives updates automatically—no Xcode, certificates, or 7-day re-signing required.
