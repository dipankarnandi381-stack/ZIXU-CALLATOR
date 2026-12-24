# ZIXU CALLATOR — Android Studio Project (Kotlin + Jetpack Compose)

- **App Name**: ZIXU CALLATOR
- **Package Name**: `com.zixu.callator`
- **Minimum SDK**: API 24 (Android 7.0, with core library desugaring for `java.time`)
- **Target / Compile SDK**: API 35
- **Language / UI**: Kotlin 2.0 + Jetpack Compose (Material 3)

## Important Build Note

This web container runs Node.js as an unprivileged user without JDK 17, Gradle, or the Android SDK (and has only ~3.8 GB free disk space), so compiled binary artifacts (`ZIXU-CALLATOR.apk` and `ZIXU-CALLATOR.aab`) cannot be built here. No placeholder or renamed files were created.

## Project Structure

```text
ZIXU-CALLATOR/
├── src/
│   ├── app/
│   │   ├── build.gradle.kts
│   │   ├── proguard-rules.pro
│   │   └── src/
│   │       ├── main/
│   │       │   ├── AndroidManifest.xml
│   │       │   ├── java/com/zixu/callator/...
│   │       │   └── res/...
│   │       └── test/java/com/zixu/callator/MathExpressionEngineTest.kt
│   ├── gradle/
│   │   ├── libs.versions.toml
│   │   └── wrapper/gradle-wrapper.properties
│   ├── .github/workflows/android-build.yml
│   ├── build.gradle.kts
│   ├── settings.gradle.kts
│   └── gradle.properties
├── assets/icon/
└── README.md
```

## Cloud Android Build Options (No Local Android Studio Required)

### 1. GitHub Actions (Recommended — Free & Pre-Configured)
1. Extract `ZIXU-CALLATOR-android-source.zip` and push the `ZIXU-CALLATOR/` folder to a GitHub repository.
2. (Optional for signed AAB) Add these repository secrets under **Settings → Secrets and variables → Actions**:
   - `ZIXU_KEYSTORE_PATH`
   - `ZIXU_KEYSTORE_PASSWORD`
   - `ZIXU_KEY_ALIAS`
   - `ZIXU_KEY_PASSWORD`
3. Run the **Build ZIXU CALLATOR APK & AAB** workflow (`.github/workflows/android-build.yml`).
4. Download both compiled artifacts directly from the workflow run:
   - `ZIXU-CALLATOR.apk` (direct-install debug APK)
   - `ZIXU-CALLATOR.aab` (release Android App Bundle for Google Play)

### 2. Codemagic CI
1. Connect your repository to [Codemagic](https://codemagic.io/).
2. Select **Android App** and set working directory to `ZIXU-CALLATOR/src`.
3. Configure build commands `gradle assembleDebug` and `gradle bundleRelease`.
4. Download the compiled `.apk` and `.aab` from the Artifacts tab.

### 3. GitHub Codespaces / Cloud Linux VM
1. Open the repo in a Linux cloud workspace with JDK 17 and Android SDK Platform 35.
2. Run inside `ZIXU-CALLATOR/src/`:
   ```bash
   gradle testDebugUnitTest
   gradle assembleDebug
   cp app/build/outputs/apk/debug/app-debug.apk ZIXU-CALLATOR.apk

   keytool -genkeypair -v \
     -keystore ~/zixu-upload-key.jks \
     -alias zixu_upload \
     -keyalg RSA -keysize 2048 -validity 10000

   gradle bundleRelease
   cp app/build/outputs/bundle/release/app-release.aab ZIXU-CALLATOR.aab
   ```

## Local Android Studio Build

1. Open `ZIXU-CALLATOR/src` in Android Studio Ladybug (or newer).
2. Let Gradle sync finish.
3. **Debug APK**: **Build → Build Bundle(s) / APK(s) → Build APK(s)** → copy to `src/ZIXU-CALLATOR.apk`.
4. **Release AAB**: **Build → Generate Signed App Bundle / APK... → Android App Bundle** → copy to `src/ZIXU-CALLATOR.aab`.
