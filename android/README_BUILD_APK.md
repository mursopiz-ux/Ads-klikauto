# Smart Publisher — Aplikasi Android Native (Kotlin + Jetpack Compose + Firebase + AdMob)

Proyek Android native ini siap dikompilasi menjadi file APK (`app-debug.apk` / `app-release.apk`) untuk perangkat Android modern (Android 7.0 Nougat / API 24 ke atas hingga Android 15 / API 35).

## Fitur Native yang Tersedia
- **Arsitektur Kotlin & Jetpack Compose Material 3** dengan skin **Obsidian Blue** & navigasi bawah Android.
- **Pemantau Koneksi Real-Time (`NetworkMonitor.kt`)**: Mendukung Wi-Fi maupun data seluler dengan izin `INTERNET` dan `ACCESS_NETWORK_STATE`, indikator **Online / Offline**, pesan pemutusan koneksi, dan pemicu sinkronisasi otomatis saat kembali online.
- **Firebase Auth & Cloud Firestore (`FirestoreSyncRepository.kt`)**: Sinkronisasi real-time (`addSnapshotListener`) untuk profil, statistik tayangan, Target Impression (50 / 100 / 500 / 1.000), dan riwayat tayangan SDK terverifikasi, lengkap dengan antrean offline lokal agar aplikasi tidak pernah berhenti saat internet terputus.
- **Sistem Iklan Resmi Terpisah (`AdConfig.kt` & `AdSdkManager.kt`)**: Mendukung Google Mobile Ads SDK (Banner Ads & Rewarded Ads sukarela), Test Ads resmi selama pengembangan, serta penghitungan tayangan murni dari callback SDK (`onAdImpression` / `onUserEarnedReward`).

## Konfigurasi Firebase (Opsional untuk Sinkronisasi Cloud Android)
1. Buka Firebase Console untuk proyek Anda (`curious-reality-0v0ns`), tambahkan aplikasi Android dengan package name `com.smartpublisher.app`.
2. Unduh file `google-services.json` dan salin ke `android/app/google-services.json`.
3. Jangan pernah memasukkan API key rahasia atau credential server ke dalam kode sumber.
*(Catatan: Tanpa `google-services.json`, proyek tetap dapat dikompilasi menjadi APK dan berjalan penuh dalam Mode Lokal).*

## Langkah Build APK Debug

### Opsi 1: Android Studio (Disarankan)
1. Buka folder `android/` di **Android Studio** (Jellyfish / Koala / Ladybug atau lebih baru).
2. Tunggu proses **Gradle Sync** selesai.
3. Pilih **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
4. File APK siap pasang ada di `app/build/outputs/apk/debug/app-debug.apk`.

### Opsi 2: Terminal / CLI (Linux, macOS, Windows)
Pastikan JDK 17 dan Android SDK (Platform 35 & Build Tools) sudah terpasang, lalu jalankan di dalam folder `android/`:
```bash
gradle assembleDebug --no-daemon
```
Atau jika wrapper sudah diinisialisasi:
```bash
./gradlew assembleDebug
```
Pasang langsung ke perangkat Android melalui USB Debugging:
```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

### Opsi 3: GitHub Actions (Otomatis di Cloud)
Workflow `.github/workflows/build-apk.yml` sudah tersedia. Unggah folder `android/` ke repositori GitHub, jalankan workflow **Build Android APK**, lalu unduh artefak **SmartPublisher-debug-apk**.
