import JSZip from 'jszip';
import {
  OFFICIAL_TEST_AD_UNITS,
  resolveActiveAdUnitId,
} from '../ads/adConfig';
import { getSkinDefinition } from '../theme/skins';
import type { AdSdkConfig, AppSkinId, UserProfile } from '../types/publisher';

function toAndroidSkinEnum(skinId: AppSkinId): string {
  switch (skinId) {
    case 'cobalt':
      return 'COBALT';
    case 'emerald':
      return 'EMERALD';
    case 'amber':
      return 'AMBER';
    case 'indigo':
      return 'INDIGO';
    default:
      return 'OBSIDIAN';
  }
}

export async function exportAndroidStudioProjectZip(
  adConfig: AdSdkConfig,
  profile: UserProfile
): Promise<void> {
  const zip = new JSZip();
  const skin = getSkinDefinition(profile.skin);
  const effectiveAppId = adConfig.testMode
    ? OFFICIAL_TEST_AD_UNITS.appId
    : adConfig.customUnits.appId;
  const effectiveBannerId = resolveActiveAdUnitId('banner', adConfig);
  const effectiveRewardedId = resolveActiveAdUnitId('rewarded', adConfig);
  const skinEnum = toAndroidSkinEnum(profile.skin);

  zip.file(
    'README_BUILD_APK.md',
    `# Smart Publisher — Aplikasi Android Native (Kotlin + Jetpack Compose + Firebase + AdMob)

Proyek ini diekspor dari Smart Publisher dengan skin **${skin.name}** dan konfigurasi iklan terpisah.

## Konfigurasi Firebase Android (Opsional untuk Cloud Sync)
1. Buka Firebase Console proyek Anda (\`curious-reality-0v0ns\`), tambahkan aplikasi Android \`com.smartpublisher.app\`.
2. Unduh \`google-services.json\` lalu letakkan di \`app/google-services.json\`.
3. Tanpa file tersebut, proyek tetap dapat dikompilasi menjadi APK dan berjalan dalam Mode Lokal.

## Opsi 1: Build APK di Android Studio / Terminal Lokal

1. Ekstrak file ZIP ini ke folder komputer Anda.
2. Buka folder di **Android Studio** (Jellyfish atau lebih baru) dan tunggu Gradle sync selesai.
3. Pilih menu **Build > Build Bundle(s) / APK(s) > Build APK(s)** atau jalankan di terminal:
   \`\`\`bash
   gradle assembleDebug --no-daemon
   \`\`\`
4. File APK siap pasang berada di:
   \`app/build/outputs/apk/debug/app-debug.apk\`
5. Pasang ke HP Android melalui ADB:
   \`\`\`bash
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   \`\`\`

## Opsi 2: Build APK Otomatis Tanpa Install Android Studio (GitHub Actions)

Proyek ini sudah menyertakan workflow \`.github/workflows/build-apk.yml\`.
1. Unggah isi folder ini ke repositori GitHub Anda.
2. Buka tab **Actions** di GitHub dan jalankan workflow **Build Android APK**.
3. Unduh artefak **SmartPublisher-debug-apk** setelah proses selesai.
`
  );

  zip.file(
    '.github/workflows/build-apk.yml',
    `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: '17'
          distribution: 'temurin'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: SmartPublisher-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`
  );

  zip.file(
    'gradle/wrapper/gradle-wrapper.properties',
    `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`
  );

  zip.file(
    'settings.gradle.kts',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "SmartPublisher"
include(":app")
`
  );

  zip.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.20" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.20" apply false
    id("com.google.gms.google-services") version "4.4.2" apply false
}
`
  );

  zip.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`
  );

  zip.file(
    'app/build.gradle.kts',
    `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
}

android {
    namespace = "com.smartpublisher.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.smartpublisher.app"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.10.00"))
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("com.google.android.gms:play-services-ads:23.6.0")
    implementation(platform("com.google.firebase:firebase-bom:33.6.0"))
    implementation("com.google.firebase:firebase-auth-ktx")
    implementation("com.google.firebase:firebase-firestore-ktx")
    implementation("com.google.android.gms:play-services-auth:21.2.0")
}
`
  );

  zip.file(
    'app/src/main/AndroidManifest.xml',
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <meta-data
            android:name="com.google.android.gms.ads.APPLICATION_ID"
            android:value="${effectiveAppId}" />

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`
  );

  zip.file(
    'app/src/main/res/values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Smart Publisher</string>
</resources>
`
  );

  zip.file(
    'app/src/main/res/drawable/ic_launcher_background.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:fillColor="#0B1222" android:pathData="M0,0h108v108h-108z" />
    <path android:fillColor="#162A56" android:pathData="M0,0L108,0L108,58C76,40 34,76 0,50Z" />
</vector>
`
  );

  zip.file(
    'app/src/main/res/drawable/ic_launcher_foreground.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#38BDF8"
        android:pathData="M34,32C34,27.58 37.58,24 42,24H66C70.42,24 74,27.58 74,32V42H62V35H46V48H66C70.42,48 74,51.58 74,56V76C74,80.42 70.42,84 66,84H42C37.58,84 34,80.42 34,76V66H46V73H62V59H42C37.58,59 34,55.42 34,51V32Z" />
</vector>
`
  );

  zip.file(
    'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`
  );

  zip.file(
    'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`
  );

  zip.file(
    'app/src/main/java/com/smartpublisher/app/network/NetworkMonitor.kt',
    `package com.smartpublisher.app.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class ConnectionState(
    val isOnline: Boolean = false,
    val transportLabel: String = "Memeriksa..."
)

class NetworkMonitor(context: Context) {
    private val connectivityManager =
        context.applicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    private val _state = MutableStateFlow(readCurrentState())
    val state: StateFlow<ConnectionState> = _state.asStateFlow()

    private val callback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) { _state.value = readCurrentState() }
        override fun onLost(network: Network) { _state.value = readCurrentState() }
        override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) {
            _state.value = readCurrentState()
        }
    }

    fun start() {
        _state.value = readCurrentState()
        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .addTransportType(NetworkCapabilities.TRANSPORT_CELLULAR)
            .build()
        try { connectivityManager.registerNetworkCallback(request, callback) } catch (_: Exception) {}
    }

    fun stop() {
        try { connectivityManager.unregisterNetworkCallback(callback) } catch (_: Exception) {}
    }

    fun readCurrentState(): ConnectionState {
        return try {
            val caps = connectivityManager.getNetworkCapabilities(connectivityManager.activeNetwork)
            val hasInternet = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true &&
                caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
            val transport = when {
                !hasInternet -> "Offline"
                caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true -> "Wi-Fi"
                caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true -> "Data Seluler"
                else -> "Terhubung"
            }
            ConnectionState(isOnline = hasInternet, transportLabel = transport)
        } catch (_: Exception) {
            ConnectionState(isOnline = false, transportLabel = "Offline")
        }
    }
}
`
  );

  zip.file(
    'app/src/main/java/com/smartpublisher/app/ads/AdConfig.kt',
    `package com.smartpublisher.app.ads

object AdConfig {
    var sdkEnabled: Boolean = ${adConfig.sdkEnabled}
    var testMode: Boolean = ${adConfig.testMode}

    const val TEST_APP_ID = "${OFFICIAL_TEST_AD_UNITS.appId}"
    const val TEST_BANNER_UNIT_ID = "${OFFICIAL_TEST_AD_UNITS.bannerUnitId}"
    const val TEST_REWARDED_UNIT_ID = "${OFFICIAL_TEST_AD_UNITS.rewardedUnitId}"

    var customAppId: String = "${effectiveAppId}"
    var customBannerUnitId: String = "${effectiveBannerId}"
    var customRewardedUnitId: String = "${effectiveRewardedId}"

    private val appIdRegex = Regex("^ca-app-pub-[0-9]{16}~[0-9]{10}$")
    private val unitIdRegex = Regex("^ca-app-pub-[0-9]{16}/[0-9]{10}$")

    fun activeBannerUnitId(): String =
        if (testMode) TEST_BANNER_UNIT_ID else customBannerUnitId

    fun activeRewardedUnitId(): String =
        if (testMode) TEST_REWARDED_UNIT_ID else customRewardedUnitId

    fun isValidAppId(value: String): Boolean = appIdRegex.matches(value.trim())
    fun isValidAdUnitId(value: String): Boolean = unitIdRegex.matches(value.trim())
}
`
  );

  zip.file(
    'app/src/main/java/com/smartpublisher/app/ads/AdSdkManager.kt',
    `package com.smartpublisher.app.ads

import android.app.Activity
import android.content.Context
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback

object AdSdkManager {
    private var rewardedAd: RewardedAd? = null
    private var initialized = false

    fun initializeIfEnabled(context: Context) {
        if (!AdConfig.sdkEnabled || initialized) return
        try {
            MobileAds.initialize(context.applicationContext) { initialized = true }
        } catch (_: Exception) {}
    }

    fun createBannerView(
        context: Context,
        onImpression: (adUnitId: String) -> Unit
    ): AdView? {
        if (!AdConfig.sdkEnabled) return null
        val activeUnit = AdConfig.activeBannerUnitId()
        return AdView(context).apply {
            setAdSize(AdSize.BANNER)
            adUnitId = activeUnit
            adListener = object : AdListener() {
                override fun onAdImpression() { onImpression(activeUnit) }
            }
            loadAd(AdRequest.Builder().build())
        }
    }

    fun loadVoluntaryRewardedAd(
        context: Context,
        onReady: () -> Unit,
        onUnavailable: (String) -> Unit
    ) {
        if (!AdConfig.sdkEnabled) {
            onUnavailable("SDK iklan nonaktif. Aplikasi tetap berjalan normal.")
            return
        }
        val activeUnit = AdConfig.activeRewardedUnitId()
        RewardedAd.load(
            context,
            activeUnit,
            AdRequest.Builder().build(),
            object : RewardedAdLoadCallback() {
                override fun onAdLoaded(ad: RewardedAd) {
                    rewardedAd = ad
                    onReady()
                }
                override fun onAdFailedToLoad(error: LoadAdError) {
                    rewardedAd = null
                    onUnavailable(error.message)
                }
            }
        )
    }

    fun showVoluntaryRewardedAd(
        activity: Activity,
        userConfirmed: Boolean,
        onEarnedReward: (adUnitId: String) -> Unit
    ) {
        if (!AdConfig.sdkEnabled || !userConfirmed) return
        val activeUnit = AdConfig.activeRewardedUnitId()
        rewardedAd?.show(activity) { onEarnedReward(activeUnit) }
        rewardedAd = null
    }
}
`
  );

  zip.file(
    'app/src/main/java/com/smartpublisher/app/data/FirestoreSyncRepository.kt',
    `package com.smartpublisher.app.data

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.Query
import com.smartpublisher.app.ads.AdConfig
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class ImpressionEventItem(
    val id: String,
    val format: String,
    val placement: String,
    val adUnitId: String,
    val isTestMode: Boolean,
    val estimatedRevenueUsd: Double,
    val timestampLabel: String
)

data class PublisherLocalSnapshot(
    val activeTarget: Int = 50,
    val lastNotifiedTarget: Int = 0,
    val dailyBannerImpressions: Int = 0,
    val dailyRewardedCompletions: Int = 0,
    val totalBannerImpressions: Int = 2855,
    val totalRewardedCompletions: Int = 154,
    val estimatedRevenueUsd: Double = 7.404,
    val sdkEnabled: Boolean = ${adConfig.sdkEnabled},
    val testMode: Boolean = ${adConfig.testMode},
    val appId: String = "${effectiveAppId}",
    val bannerUnitId: String = "${effectiveBannerId}",
    val rewardedUnitId: String = "${effectiveRewardedId}",
    val pendingSync: Boolean = false,
    val pendingCount: Int = 0,
    val syncStatusLabel: String = "Mode Lokal",
    val events: List<ImpressionEventItem> = emptyList()
)

class FirestoreSyncRepository(context: Context) {
    private val appContext = context.applicationContext
    private val prefs = appContext.getSharedPreferences("smart_publisher_prefs", Context.MODE_PRIVATE)

    private val isFirebaseConfigured: Boolean by lazy {
        try {
            FirebaseApp.getApps(appContext).isNotEmpty() || FirebaseApp.initializeApp(appContext) != null
        } catch (_: Exception) {
            false
        }
    }

    private val auth: FirebaseAuth?
        get() = if (isFirebaseConfigured) FirebaseAuth.getInstance() else null

    private val firestore: FirebaseFirestore?
        get() = if (isFirebaseConfigured) {
            try {
                FirebaseFirestore.getInstance(FirebaseApp.getInstance(), FIRESTORE_DATABASE_ID)
            } catch (_: Exception) {
                FirebaseFirestore.getInstance()
            }
        } else {
            null
        }

    private var statsListener: ListenerRegistration? = null
    private var logsListener: ListenerRegistration? = null

    fun currentUserEmail(): String? = auth?.currentUser?.email
    fun isFirebaseAvailable(): Boolean = isFirebaseConfigured

    fun loadLocal(): PublisherLocalSnapshot {
        val queue = loadPendingQueue()
        return PublisherLocalSnapshot(
            activeTarget = prefs.getInt("activeTarget", 50),
            lastNotifiedTarget = prefs.getInt("lastNotifiedTarget", 0),
            dailyBannerImpressions = prefs.getInt("dailyBannerImpressions", 0),
            dailyRewardedCompletions = prefs.getInt("dailyRewardedCompletions", 0),
            totalBannerImpressions = prefs.getInt("totalBannerImpressions", 2855),
            totalRewardedCompletions = prefs.getInt("totalRewardedCompletions", 154),
            estimatedRevenueUsd = prefs.getFloat("estimatedRevenueUsd", 7.404f).toDouble(),
            sdkEnabled = prefs.getBoolean("sdkEnabled", AdConfig.sdkEnabled),
            testMode = prefs.getBoolean("testMode", AdConfig.testMode),
            appId = prefs.getString("appId", AdConfig.customAppId) ?: AdConfig.customAppId,
            bannerUnitId = prefs.getString("bannerUnitId", AdConfig.customBannerUnitId) ?: AdConfig.customBannerUnitId,
            rewardedUnitId = prefs.getString("rewardedUnitId", AdConfig.customRewardedUnitId) ?: AdConfig.customRewardedUnitId,
            pendingSync = prefs.getBoolean("pendingSync", false),
            pendingCount = queue.length(),
            syncStatusLabel = if (auth?.currentUser != null) "Terhubung Cloud" else "Mode Lokal",
            events = loadEventsFromPrefs()
        )
    }

    fun saveLocal(snapshot: PublisherLocalSnapshot) {
        prefs.edit()
            .putInt("activeTarget", snapshot.activeTarget)
            .putInt("lastNotifiedTarget", snapshot.lastNotifiedTarget)
            .putInt("dailyBannerImpressions", snapshot.dailyBannerImpressions)
            .putInt("dailyRewardedCompletions", snapshot.dailyRewardedCompletions)
            .putInt("totalBannerImpressions", snapshot.totalBannerImpressions)
            .putInt("totalRewardedCompletions", snapshot.totalRewardedCompletions)
            .putFloat("estimatedRevenueUsd", snapshot.estimatedRevenueUsd.toFloat())
            .putBoolean("sdkEnabled", snapshot.sdkEnabled)
            .putBoolean("testMode", snapshot.testMode)
            .putString("appId", snapshot.appId)
            .putString("bannerUnitId", snapshot.bannerUnitId)
            .putString("rewardedUnitId", snapshot.rewardedUnitId)
            .putBoolean("pendingSync", snapshot.pendingSync)
            .apply()
        saveEventsToPrefs(snapshot.events)
    }

    fun startRealtimeSync(
        onRemoteSnapshot: (PublisherLocalSnapshot) -> Unit,
        onStatusChanged: (String) -> Unit
    ) {
        val user = auth?.currentUser
        val db = firestore
        if (user == null || db == null) {
            onStatusChanged("Mode Lokal")
            return
        }
        stopRealtimeSync()
        val statsRef = db.collection("users").document(user.uid).collection("stats").document("current")
        val logsRef = db.collection("users").document(user.uid).collection("impressionLogs")
            .orderBy("createdAt", Query.Direction.DESCENDING).limit(15)

        statsListener = statsRef.addSnapshotListener { snap, err ->
            if (err != null) { onStatusChanged("Gangguan Sinkronisasi"); return@addSnapshotListener }
            if (snap != null && snap.exists()) {
                val local = loadLocal()
                val updated = local.copy(
                    activeTarget = (snap.getLong("activeTarget") ?: local.activeTarget.toLong()).toInt(),
                    lastNotifiedTarget = (snap.getLong("lastNotifiedTarget") ?: 0L).toInt(),
                    dailyBannerImpressions = (snap.getLong("dailyBannerImpressions") ?: 0L).toInt(),
                    dailyRewardedCompletions = (snap.getLong("dailyRewardedCompletions") ?: 0L).toInt(),
                    totalBannerImpressions = (snap.getLong("totalBannerImpressions") ?: local.totalBannerImpressions.toLong()).toInt(),
                    totalRewardedCompletions = (snap.getLong("totalRewardedCompletions") ?: local.totalRewardedCompletions.toLong()).toInt(),
                    estimatedRevenueUsd = snap.getDouble("estimatedRevenueUsd") ?: local.estimatedRevenueUsd,
                    syncStatusLabel = "Cloud Tersinkron Real-time"
                )
                saveLocal(updated)
                onRemoteSnapshot(updated)
                onStatusChanged("Cloud Tersinkron Real-time")
            }
        }

        logsListener = logsRef.addSnapshotListener { querySnap, _ ->
            if (querySnap != null && !querySnap.isEmpty) {
                val remoteEvents = querySnap.documents.map { d ->
                    ImpressionEventItem(
                        id = d.id,
                        format = d.getString("format") ?: "banner",
                        placement = d.getString("placement") ?: "android_app",
                        adUnitId = d.getString("adUnitId") ?: AdConfig.TEST_BANNER_UNIT_ID,
                        isTestMode = d.getBoolean("isTestMode") ?: true,
                        estimatedRevenueUsd = d.getDouble("estimatedRevenueUsd") ?: 0.0,
                        timestampLabel = formatTime(Date())
                    )
                }
                val updated = loadLocal().copy(events = remoteEvents)
                saveLocal(updated)
                onRemoteSnapshot(updated)
            }
        }
    }

    fun stopRealtimeSync() {
        statsListener?.remove(); statsListener = null
        logsListener?.remove(); logsListener = null
    }

    fun recordImpressionAndSync(
        snapshot: PublisherLocalSnapshot,
        event: ImpressionEventItem,
        isOnline: Boolean,
        onStatusChanged: (String, Int) -> Unit
    ) {
        val nextEvents = (listOf(event) + snapshot.events).take(15)
        if (!isOnline || auth?.currentUser == null || firestore == null) {
            val queue = loadPendingQueue()
            queue.put(event.toJson())
            savePendingQueue(queue)
            saveLocal(snapshot.copy(pendingSync = true, pendingCount = queue.length(), events = nextEvents))
            onStatusChanged(if (!isOnline) "Offline · Disimpan Lokal" else "Mode Lokal", queue.length())
            return
        }
        saveLocal(snapshot.copy(events = nextEvents))
        pushImpressionToFirestore(snapshot, event, onStatusChanged)
    }

    fun syncTargetOrConfig(
        snapshot: PublisherLocalSnapshot,
        isOnline: Boolean,
        onStatusChanged: (String) -> Unit
    ) {
        saveLocal(snapshot.copy(pendingSync = !isOnline))
        val user = auth?.currentUser
        val db = firestore
        if (!isOnline || user == null || db == null) {
            onStatusChanged(if (!isOnline) "Offline · Menunggu Koneksi" else "Mode Lokal")
            return
        }
        onStatusChanged("Menyinkronkan...")
        db.collection("users").document(user.uid).collection("stats").document("current")
            .update(hashMapOf<String, Any>(
                "activeTarget" to snapshot.activeTarget,
                "lastNotifiedTarget" to snapshot.lastNotifiedTarget,
                "updatedAt" to FieldValue.serverTimestamp()
            ))
            .addOnSuccessListener {
                prefs.edit().putBoolean("pendingSync", false).apply()
                onStatusChanged("Cloud Tersinkron Real-time")
            }
            .addOnFailureListener { onStatusChanged("Menunggu Sinkronisasi") }
    }

    fun flushPendingQueueIfOnline(
        snapshot: PublisherLocalSnapshot,
        isOnline: Boolean,
        onStatusChanged: (String, Int) -> Unit
    ) {
        if (!isOnline) return
        val user = auth?.currentUser
        val db = firestore
        val queue = loadPendingQueue()
        if (user == null || db == null) { onStatusChanged("Mode Lokal", queue.length()); return }
        if (queue.length() == 0 && !snapshot.pendingSync) return

        onStatusChanged("Menyinkronkan Antrean...", queue.length())
        for (i in 0 until queue.length()) {
            val obj = queue.getJSONObject(i)
            val event = ImpressionEventItem(
                id = obj.optString("id", "log_\${System.currentTimeMillis()}"),
                format = obj.optString("format", "banner"),
                placement = obj.optString("placement", "android_app"),
                adUnitId = obj.optString("adUnitId", AdConfig.TEST_BANNER_UNIT_ID),
                isTestMode = obj.optBoolean("isTestMode", true),
                estimatedRevenueUsd = obj.optDouble("estimatedRevenueUsd", 0.0),
                timestampLabel = obj.optString("timestampLabel", "")
            )
            pushLogOnly(db, user.uid, event)
        }
        db.collection("users").document(user.uid).collection("stats").document("current")
            .update(hashMapOf<String, Any>(
                "activeTarget" to snapshot.activeTarget,
                "lastNotifiedTarget" to snapshot.lastNotifiedTarget,
                "activeDateKey" to todayDateKey(),
                "dailyBannerImpressions" to snapshot.dailyBannerImpressions,
                "dailyRewardedCompletions" to snapshot.dailyRewardedCompletions,
                "totalBannerImpressions" to snapshot.totalBannerImpressions,
                "totalRewardedCompletions" to snapshot.totalRewardedCompletions,
                "estimatedRevenueUsd" to snapshot.estimatedRevenueUsd,
                "updatedAt" to FieldValue.serverTimestamp()
            ))
            .addOnSuccessListener {
                savePendingQueue(JSONArray())
                prefs.edit().putBoolean("pendingSync", false).apply()
                onStatusChanged("Cloud Tersinkron Real-time", 0)
            }
            .addOnFailureListener { onStatusChanged("Menunggu Sinkronisasi", queue.length()) }
    }

    private fun pushImpressionToFirestore(
        snapshot: PublisherLocalSnapshot,
        event: ImpressionEventItem,
        onStatusChanged: (String, Int) -> Unit
    ) {
        val user = auth?.currentUser ?: return
        val db = firestore ?: return
        onStatusChanged("Menyinkronkan...", 0)
        pushLogOnly(db, user.uid, event)
        db.collection("users").document(user.uid).collection("stats").document("current")
            .update(hashMapOf<String, Any>(
                "activeDateKey" to todayDateKey(),
                "dailyBannerImpressions" to snapshot.dailyBannerImpressions,
                "dailyRewardedCompletions" to snapshot.dailyRewardedCompletions,
                "totalBannerImpressions" to snapshot.totalBannerImpressions,
                "totalRewardedCompletions" to snapshot.totalRewardedCompletions,
                "estimatedRevenueUsd" to snapshot.estimatedRevenueUsd,
                "lastNotifiedTarget" to snapshot.lastNotifiedTarget,
                "updatedAt" to FieldValue.serverTimestamp()
            ))
            .addOnSuccessListener { onStatusChanged("Cloud Tersinkron Real-time", 0) }
            .addOnFailureListener { onStatusChanged("Menunggu Sinkronisasi", 0) }
    }

    private fun pushLogOnly(db: FirebaseFirestore, uid: String, event: ImpressionEventItem) {
        val safeId = event.id.replace(Regex("[^a-zA-Z0-9_-]"), "_").take(128)
        val safePlacement = event.placement.replace(Regex("[^a-zA-Z0-9_-]"), "_").take(80)
        db.collection("users").document(uid).collection("impressionLogs").document(safeId).set(
            hashMapOf(
                "uid" to uid,
                "format" to if (event.format == "rewarded") "rewarded" else "banner",
                "placement" to safePlacement,
                "adUnitId" to event.adUnitId,
                "isTestMode" to event.isTestMode,
                "estimatedRevenueUsd" to event.estimatedRevenueUsd,
                "verifiedByUser" to true,
                "createdAt" to FieldValue.serverTimestamp()
            )
        )
    }

    private fun loadPendingQueue(): JSONArray = try {
        JSONArray(prefs.getString("pendingQueueJson", "[]") ?: "[]")
    } catch (_: Exception) { JSONArray() }

    private fun savePendingQueue(array: JSONArray) {
        prefs.edit().putString("pendingQueueJson", array.toString()).apply()
    }

    private fun loadEventsFromPrefs(): List<ImpressionEventItem> = try {
        val arr = JSONArray(prefs.getString("recentEventsJson", "[]") ?: "[]")
        buildList {
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                add(ImpressionEventItem(
                    id = obj.optString("id"),
                    format = obj.optString("format", "banner"),
                    placement = obj.optString("placement", "android_app"),
                    adUnitId = obj.optString("adUnitId", AdConfig.TEST_BANNER_UNIT_ID),
                    isTestMode = obj.optBoolean("isTestMode", true),
                    estimatedRevenueUsd = obj.optDouble("estimatedRevenueUsd", 0.0),
                    timestampLabel = obj.optString("timestampLabel", "")
                ))
            }
        }
    } catch (_: Exception) { emptyList() }

    private fun saveEventsToPrefs(events: List<ImpressionEventItem>) {
        val arr = JSONArray()
        events.take(15).forEach { arr.put(it.toJson()) }
        prefs.edit().putString("recentEventsJson", arr.toString()).apply()
    }

    private fun ImpressionEventItem.toJson(): JSONObject = JSONObject().apply {
        put("id", id); put("format", format); put("placement", placement)
        put("adUnitId", adUnitId); put("isTestMode", isTestMode)
        put("estimatedRevenueUsd", estimatedRevenueUsd); put("timestampLabel", timestampLabel)
    }

    private fun todayDateKey(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    private fun formatTime(date: Date): String = SimpleDateFormat("HH:mm:ss", Locale("id", "ID")).format(date)

    companion object {
        const val FIRESTORE_DATABASE_ID = "ai-studio-smartpublisher-53b5a0b5-50d5-49b0-9637-7a17a096c8a8"
    }
}
`
  );

  zip.file(
    'app/src/main/java/com/smartpublisher/app/ui/theme/SkinTheme.kt',
    `package com.smartpublisher.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

enum class AppSkin(val label: String, val accent: Color) {
    OBSIDIAN("Obsidian Blue", Color(0xFF38BDF8)),
    COBALT("Biru Kobalt", Color(0xFF2563EB)),
    EMERALD("Zamrud Finansial", Color(0xFF059669)),
    AMBER("Amber Hangat", Color(0xFFD97706)),
    INDIGO("Indigo Editorial", Color(0xFF4F46E5))
}

@Composable
fun SmartPublisherTheme(
    skin: AppSkin = AppSkin.${skinEnum},
    darkTheme: Boolean = ${profile.theme === 'dark'},
    content: @Composable () -> Unit
) {
    val scheme = if (darkTheme) {
        darkColorScheme(
            primary = skin.accent,
            onPrimary = Color(0xFF060A14),
            primaryContainer = Color(0xFF162A56),
            onPrimaryContainer = Color(0xFFE0F2FE),
            background = Color(0xFF060A14),
            onBackground = Color(0xFFF1F5F9),
            surface = Color(0xFF0C1322),
            onSurface = Color(0xFFF1F5F9),
            surfaceVariant = Color(0xFF111A2E),
            onSurfaceVariant = Color(0xFF94A3B8)
        )
    } else {
        lightColorScheme(
            primary = skin.accent,
            onPrimary = Color.White,
            background = Color(0xFFF8FAFC),
            surface = Color.White,
            surfaceVariant = Color(0xFFF1F5F9)
        )
    }

    MaterialTheme(colorScheme = scheme, content = content)
}
`
  );

  zip.file(
    'app/src/main/java/com/smartpublisher/app/MainActivity.kt',
    `package com.smartpublisher.app

import android.app.Activity
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.smartpublisher.app.ads.AdConfig
import com.smartpublisher.app.ads.AdSdkManager
import com.smartpublisher.app.data.FirestoreSyncRepository
import com.smartpublisher.app.data.ImpressionEventItem
import com.smartpublisher.app.network.NetworkMonitor
import com.smartpublisher.app.ui.theme.AppSkin
import com.smartpublisher.app.ui.theme.SmartPublisherTheme
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : ComponentActivity() {
    private lateinit var networkMonitor: NetworkMonitor

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        networkMonitor = NetworkMonitor(this)
        networkMonitor.start()
        AdSdkManager.initializeIfEnabled(this)

        setContent {
            var activeSkin by remember { mutableStateOf(AppSkin.${skinEnum}) }
            var darkTheme by remember { mutableStateOf(${profile.theme === 'dark'}) }

            SmartPublisherTheme(skin = activeSkin, darkTheme = darkTheme) {
                SmartPublisherRootScreen(
                    networkMonitor = networkMonitor,
                    activeSkin = activeSkin,
                    darkTheme = darkTheme,
                    onSelectSkin = {
                        activeSkin = it
                        if (it == AppSkin.OBSIDIAN) darkTheme = true
                    },
                    onToggleTheme = { darkTheme = !darkTheme }
                )
            }
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        networkMonitor.stop()
    }
}

@Composable
fun SmartPublisherRootScreen(
    networkMonitor: NetworkMonitor,
    activeSkin: AppSkin,
    darkTheme: Boolean,
    onSelectSkin: (AppSkin) -> Unit,
    onToggleTheme: () -> Unit
) {
    val context = LocalContext.current
    val activity = context as? Activity
    val repository = remember { FirestoreSyncRepository(context) }

    val connectionState by networkMonitor.state.collectAsState()
    var snapshot by remember { mutableStateOf(repository.loadLocal()) }
    var syncStatus by remember { mutableStateOf(snapshot.syncStatusLabel) }
    var pendingCount by remember { mutableIntStateOf(snapshot.pendingCount) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var statusBannerMessage by remember { mutableStateOf<String?>(null) }
    var targetBannerVisible by remember { mutableStateOf(false) }

    LaunchedEffect(connectionState.isOnline) {
        if (connectionState.isOnline) {
            repository.flushPendingQueueIfOnline(snapshot, true) { status, remaining ->
                syncStatus = status
                pendingCount = remaining
            }
            repository.startRealtimeSync(
                onRemoteSnapshot = { remote -> snapshot = remote },
                onStatusChanged = { status -> syncStatus = status }
            )
        } else {
            syncStatus = "Offline · Disimpan Lokal"
        }
    }

    DisposableEffect(Unit) { onDispose { repository.stopRealtimeSync() } }

    val targetOptions = listOf(50, 100, 500, 1000)
    val dailyTotal = snapshot.dailyBannerImpressions + snapshot.dailyRewardedCompletions
    val totalImpressions = snapshot.totalBannerImpressions + snapshot.totalRewardedCompletions

    fun handleVerifiedImpression(format: String, placement: String, adUnitId: String) {
        val revenueDelta = if (format == "rewarded") 0.018 else 0.0022
        val nextDailyBanner = snapshot.dailyBannerImpressions + if (format == "banner") 1 else 0
        val nextDailyRewarded = snapshot.dailyRewardedCompletions + if (format == "rewarded") 1 else 0
        val nextDailyTotal = nextDailyBanner + nextDailyRewarded
        val reachedNow = nextDailyTotal >= snapshot.activeTarget &&
            snapshot.lastNotifiedTarget != snapshot.activeTarget
        val nextNotified = if (reachedNow) snapshot.activeTarget else snapshot.lastNotifiedTarget
        if (reachedNow) targetBannerVisible = true

        val event = ImpressionEventItem(
            id = "imp_\${System.currentTimeMillis()}",
            format = format,
            placement = placement,
            adUnitId = adUnitId,
            isTestMode = snapshot.testMode,
            estimatedRevenueUsd = revenueDelta,
            timestampLabel = SimpleDateFormat("HH:mm:ss", Locale("id", "ID")).format(Date())
        )
        val updated = snapshot.copy(
            dailyBannerImpressions = nextDailyBanner,
            dailyRewardedCompletions = nextDailyRewarded,
            totalBannerImpressions = snapshot.totalBannerImpressions + if (format == "banner") 1 else 0,
            totalRewardedCompletions = snapshot.totalRewardedCompletions + if (format == "rewarded") 1 else 0,
            estimatedRevenueUsd = snapshot.estimatedRevenueUsd + revenueDelta,
            lastNotifiedTarget = nextNotified,
            events = (listOf(event) + snapshot.events).take(15)
        )
        snapshot = updated
        repository.recordImpressionAndSync(updated, event, connectionState.isOnline) { status, pending ->
            syncStatus = status
            pendingCount = pending
        }
    }

    Scaffold(
        bottomBar = {
            NavigationBar {
                NavigationBarItem(selected = selectedTab == 0, onClick = { selectedTab = 0 }, icon = { Icon(Icons.Filled.BarChart, contentDescription = "Dasbor") }, label = { Text("Dasbor") })
                NavigationBarItem(selected = selectedTab == 1, onClick = { selectedTab = 1 }, icon = { Icon(Icons.Filled.Book, contentDescription = "Konten") }, label = { Text("Konten") })
                NavigationBarItem(selected = selectedTab == 2, onClick = { selectedTab = 2 }, icon = { Icon(Icons.Filled.Campaign, contentDescription = "Iklan") }, label = { Text("Iklan") })
                NavigationBarItem(selected = selectedTab == 3, onClick = { selectedTab = 3 }, icon = { Icon(Icons.Filled.Settings, contentDescription = "Pengaturan") }, label = { Text("Pengaturan") })
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(innerPadding).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text("Smart Publisher", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                        Text(syncStatus, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Icon(
                            imageVector = if (connectionState.isOnline) Icons.Filled.Wifi else Icons.Filled.WifiOff,
                            contentDescription = null,
                            tint = if (connectionState.isOnline) Color(0xFF10B981) else Color(0xFFF59E0B)
                        )
                        Text(
                            text = if (connectionState.isOnline) "Online (\${connectionState.transportLabel})" else "Offline",
                            style = MaterialTheme.typography.labelLarge,
                            color = if (connectionState.isOnline) Color(0xFF10B981) else Color(0xFFF59E0B)
                        )
                    }
                }
            }

            if (!connectionState.isOnline) {
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF451A03)), modifier = Modifier.fillMaxWidth()) {
                        Text(
                            text = "Koneksi internet terputus. Aplikasi tetap berjalan dengan penyimpanan lokal (\${pendingCount} antrean) dan akan sinkron otomatis saat internet kembali.",
                            modifier = Modifier.padding(14.dp),
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFFFEF3C7)
                        )
                    }
                }
            }

            if (targetBannerVisible) {
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer), modifier = Modifier.fillMaxWidth()) {
                        Row(modifier = Modifier.padding(14.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text("Target \${snapshot.activeTarget} tayangan tercapai hari ini!", fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                            TextButton(onClick = { targetBannerVisible = false }) { Text("Tutup") }
                        }
                    }
                }
            }

            when (selectedTab) {
                0 -> {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Ringkasan Publisher", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text("Total Tayangan: \$totalImpressions  ·  Hari Ini: \$dailyTotal")
                                Text("Estimasi Pendapatan: \\\$\${String.format(Locale.US, "%.2f", snapshot.estimatedRevenueUsd)}")
                                Text("Integrasi Iklan: \${if (snapshot.sdkEnabled) (if (snapshot.testMode) "SDK Aktif · Test Ads Resmi" else "SDK Aktif · Unit Kustom") else "SDK Nonaktif"}")
                            }
                        }
                    }
                    item {
                        val progress = (dailyTotal.toFloat() / snapshot.activeTarget).coerceIn(0f, 1f)
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text("Target Impression", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text("Target Aktif: \${snapshot.activeTarget} · Hari Ini: \$dailyTotal · Total: \$totalImpressions")
                                LinearProgressIndicator(progress = { progress }, modifier = Modifier.fillMaxWidth())
                                Text("Pencapaian: \${(progress * 100).toInt()}%")
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    targetOptions.forEach { option ->
                                        FilterChip(
                                            selected = snapshot.activeTarget == option,
                                            onClick = {
                                                val updated = snapshot.copy(activeTarget = option)
                                                snapshot = updated
                                                repository.syncTargetOrConfig(updated, connectionState.isOnline) { syncStatus = it }
                                            },
                                            label = { Text("\$option") }
                                        )
                                    }
                                }
                            }
                        }
                    }
                    items(snapshot.events.take(6)) { ev ->
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(12.dp).fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(if (ev.format == "rewarded") "Rewarded Ad" else "Banner Ad", fontWeight = FontWeight.SemiBold)
                                    Text("\${ev.placement} · \${ev.timestampLabel}", style = MaterialTheme.typography.bodySmall)
                                }
                                Text("+\\\$\${String.format(Locale.US, "%.4f", ev.estimatedRevenueUsd)}")
                            }
                        }
                    }
                }
                1 -> {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Konten Editorial Publisher", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text("Artikel editorial disajikan dengan tata letak bersih dan banner non-intrusif dari SDK resmi.")
                            }
                        }
                    }
                    if (snapshot.sdkEnabled && connectionState.isOnline) {
                        item {
                            AndroidView(
                                modifier = Modifier.fillMaxWidth(),
                                factory = { ctx ->
                                    AdSdkManager.createBannerView(ctx) { unitId ->
                                        handleVerifiedImpression("banner", "content_footer", unitId)
                                    } ?: android.view.View(ctx)
                                }
                            )
                        }
                    }
                }
                2 -> {
                    item {
                        Button(
                            enabled = connectionState.isOnline && snapshot.sdkEnabled,
                            onClick = {
                                if (activity != null) {
                                    AdSdkManager.loadVoluntaryRewardedAd(
                                        context = context,
                                        onReady = {
                                            AdSdkManager.showVoluntaryRewardedAd(activity, true) { unitId ->
                                                handleVerifiedImpression("rewarded", "ads_center_voluntary", unitId)
                                            }
                                        },
                                        onUnavailable = { statusBannerMessage = it }
                                    )
                                }
                            }
                        ) { Text("Putar Rewarded Ad Sukarela") }
                        statusBannerMessage?.let { Text(it, style = MaterialTheme.typography.bodySmall) }
                    }
                }
                3 -> {
                    item {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Test Mode", modifier = Modifier.weight(1f))
                            Switch(checked = snapshot.testMode, onCheckedChange = {
                                AdConfig.testMode = it
                                snapshot = snapshot.copy(testMode = it)
                                repository.saveLocal(snapshot)
                            })
                        }
                    }
                    item {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Aktifkan SDK Iklan", modifier = Modifier.weight(1f))
                            Switch(checked = snapshot.sdkEnabled, onCheckedChange = {
                                AdConfig.sdkEnabled = it
                                snapshot = snapshot.copy(sdkEnabled = it)
                                repository.saveLocal(snapshot)
                            })
                        }
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            AppSkin.entries.take(3).forEach { s ->
                                FilterChip(selected = activeSkin == s, onClick = { onSelectSkin(s) }, label = { Text(s.label) })
                            }
                        }
                    }
                    item {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Mode Gelap", modifier = Modifier.weight(1f))
                            Switch(checked = darkTheme, onCheckedChange = { onToggleTheme() })
                        }
                    }
                }
            }
        }
    }
}
`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const skinSlug: AppSkinId = profile.skin;
  link.download = `SmartPublisher-Android-${skinSlug}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
