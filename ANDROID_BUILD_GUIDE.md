# RJ CAR RACING 3D — Android APK & Play Store AAB Build Guide

This project is packaged with **Capacitor Android** (`com.rjcarracing.game3d`) and pre-configured for:
- Landscape orientation (`sensorLandscape`)
- Fullscreen sticky immersive display + notch support
- Hardware-accelerated WebGL / Three.js rendering
- Persistent `localStorage` career saves & Web Audio engine/SFX
- Native Android hardware Back button and `EXIT` support

---

## Prerequisites (Local Machine)
1. **Node.js** 18+ (`npm install`)
2. **Java JDK 17** (included with Android Studio or Temurin JDK 17)
3. **Android Studio** (with Android SDK Platform 35 & Build-Tools 35 installed)

---

## 1. Sync Web Game Assets into Android
Whenever you update the web game code, rebuild and sync it into `android/`:

```bash
npm run cap:sync
```

This runs `vite build` and copies the bundled Three.js game into `android/app/src/main/assets/public`.

---

## 2. Create a Release Signing Keystore (One-Time)
From the project root, generate your upload keystore using `keytool`:

```bash
keytool -genkey -v -keystore rj-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias rj-racing-key
```

Keep `rj-release-key.jks` and your passwords backed up safely — Google Play requires the same key for future app updates.

---

## 3. Configure Signing Credentials
Copy the template file and fill in your keystore passwords:

```bash
cp android/keystore.properties.example android/keystore.properties
```

Edit `android/keystore.properties`:
```properties
storeFile=../rj-release-key.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=rj-racing-key
keyPassword=YOUR_KEY_PASSWORD
```
*(Note: `storeFile` is resolved relative to `android/`, so `../rj-release-key.jks` points to `rj-release-key.jks` in the project root.)*

---

## 4. Build Signed APK & Google Play AAB

### Option A: Command Line (Gradle)
```bash
cd android

# 1. Signed Release APK (for direct device installation / sideloading)
./gradlew assembleRelease

# 2. Signed Release AAB (required for Google Play Store upload)
./gradlew bundleRelease
```

On Windows PowerShell/CMD, use `gradlew.bat assembleRelease` and `gradlew.bat bundleRelease`.

**Output Locations:**
- **Signed APK:** `android/app/build/outputs/apk/release/app-release.apk`
- **Signed AAB (Play Store):** `android/app/build/outputs/bundle/release/app-release.aab`

### Option B: Android Studio GUI
1. Run `npm run cap:open` (or open the `android/` folder in Android Studio).
2. Wait for Gradle Sync to finish.
3. Go to **Build → Generate Signed Bundle / APK...**
4. Choose **Android App Bundle** (for Play Store) or **APK** (for direct install), select `rj-release-key.jks`, choose **release**, and click **Create**.

---

## 5. Installing & Testing on an Android Device
```bash
adb install android/app/build/outputs/apk/release/app-release.apk
```
