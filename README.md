# ZIXU CALLATOR

Premium dark-mode Android calculator starter project built with Kotlin and Jetpack Compose.

## Project details
- Application ID: `com.zixu.callator`
- Minimum Android: API 24 (Android 7.0)
- Compile / target SDK: 35
- Kotlin + Jetpack Compose + Material 3
- Offline arithmetic and scientific expression parser (no `eval`)
- Calculation history saved locally; memory keys; clipboard copy/paste
- Tools: percentage, BMI, number-base conversion, date difference, distance conversion, live currency rates via Frankfurter

## Open in Android Studio
1. Extract `ZIXU-CALLATOR.zip`.
2. Open the extracted `ZIXU-CALLATOR` folder in Android Studio.
3. Install Android SDK Platform 35 and Build Tools 35.0.0 from SDK Manager.
4. Use JDK 17. Allow Gradle sync to finish.
5. Run the `app` configuration on a device or emulator.

This repository intentionally uses a Gradle 8.9 build in GitHub Actions. If opening in Android Studio asks for a wrapper, open the terminal at the project root and run `gradle wrapper --gradle-version 8.9`, or use Android Studio's Gradle wrapper generation. The GitHub workflow uses a provisioned Gradle installation and does not depend on a checked-in wrapper JAR.

## Build locally
With Gradle 8.9, JDK 17, Android SDK 35 installed:

```bash
gradle :app:assembleDebug
gradle :app:bundleRelease
```

Artifacts:
- `app/build/outputs/apk/debug/app-debug.apk`
- `app/build/outputs/bundle/release/app-release.aab`

The GitHub Actions workflow copies these to `src/ZIXU-CALLATOR.apk` and `src/ZIXU-CALLATOR.aab` and uploads them as a workflow artifact.

## Release signing
The release build is not signed by a private upload key in this source archive. For Google Play, create and protect your own upload keystore, then configure a Gradle signing config locally using environment variables or `~/.gradle/gradle.properties`. Never commit the keystore, passwords, or private signing material. A Play-ready upload requires a correctly signed release AAB and Play App Signing setup.

## Screenshot supplied with the request
`assets/screenshots/github-actions-status.png` preserves the supplied Live Build image. It shows steps 1-3 successful, **Setup Android SDK failed**, and the remaining build steps skipped. The workflow in `.github/workflows/android-build.yml` explicitly installs Android SDK platform 35 and build-tools 35.0.0 before running Gradle, addressing the failure point visible in that screenshot.

## Current implementation notes
The core calculator, safe expression parser, local history, memory controls, clipboard controls, degree/radian mode and listed starter tools are implemented. Currency rates require internet; all basic/scientific expression calculations work offline. This is a first complete project baseline, not a claim that every production QA item (especially physical-device installation, all landscape edge cases, signed Play release, and all scientific-domain edge cases) has been certified. No APK/AAB is included in this ZIP because this environment has no Android SDK/Gradle installation to compile and verify genuine Android packages. Use the included GitHub Actions workflow or Android Studio to produce them.
