import JSZip from 'jszip';
import {
  OFFICIAL_TEST_AD_UNITS,
  resolveActiveAdUnitId,
} from '../ads/adConfig';
import { getSkinDefinition } from '../theme/skins';
import type { AdSdkConfig, AppSkinId, UserProfile } from '../types/publisher';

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

  zip.file(
    'README_BUILD_APK.md',
    `# Smart Publisher — Proyek Android Studio (Kotlin + Material 3)

Proyek ini diekspor dari Smart Publisher dengan skin **${skin.name}** dan konfigurasi iklan terpisah.

## Opsi 1: Build APK di Android Studio / Terminal Lokal

1. Ekstrak file ZIP ini ke folder komputer Anda.
2. Buka folder di **Android Studio** (Jellyfish atau lebih baru) dan tunggu Gradle sync selesai.
3. Pilih menu **Build > Build Bundle(s) / APK(s) > Build APK(s)** atau jalankan di terminal:
   \`\`\`bash
   ./gradlew assembleDebug
   \`\`\`
4. File APK siap pasang berada di:
   \`app/build/outputs/apk/debug/app-debug.apk\`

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
}
`
  );

  zip.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
`
  );

  zip.file(
    'app/build.gradle.kts',
    `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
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
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("com.google.android.gms:play-services-ads:23.6.0")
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
        android:label="Smart Publisher"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">

        <meta-data
            android:name="com.google.android.gms.ads.APPLICATION_ID"
            android:value="${effectiveAppId}" />

        <activity
            android:name=".MainActivity"
            android:exported="true">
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
    'app/src/main/java/com/smartpublisher/app/ads/AdConfig.kt',
    `package com.smartpublisher.app.ads

/**
 * Konfigurasi Iklan Terpisah (Decoupled Ad Config).
 * Test Mode selalu diaktifkan selama pengembangan untuk mencegah pemakaian ID produksi.
 */
object AdConfig {
    var sdkEnabled: Boolean = ${adConfig.sdkEnabled}
    var testMode: Boolean = ${adConfig.testMode}

    const val TEST_BANNER_UNIT_ID = "${OFFICIAL_TEST_AD_UNITS.bannerUnitId}"
    const val TEST_REWARDED_UNIT_ID = "${OFFICIAL_TEST_AD_UNITS.rewardedUnitId}"

    var customBannerUnitId: String = "${effectiveBannerId}"
    var customRewardedUnitId: String = "${effectiveRewardedId}"

    fun activeBannerUnitId(): String =
        if (testMode) TEST_BANNER_UNIT_ID else customBannerUnitId

    fun activeRewardedUnitId(): String =
        if (testMode) TEST_REWARDED_UNIT_ID else customRewardedUnitId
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
        MobileAds.initialize(context) { initialized = true }
    }

    fun createBannerView(
        context: Context,
        onImpression: () -> Unit
    ): AdView? {
        if (!AdConfig.sdkEnabled) return null
        return AdView(context).apply {
            setAdSize(AdSize.BANNER)
            adUnitId = AdConfig.activeBannerUnitId()
            adListener = object : AdListener() {
                override fun onAdImpression() {
                    onImpression()
                }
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
        val request = AdRequest.Builder().build()
        RewardedAd.load(
            context,
            AdConfig.activeRewardedUnitId(),
            request,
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
        onEarnedReward: () -> Unit
    ) {
        if (!AdConfig.sdkEnabled || !userConfirmed) return
        rewardedAd?.show(activity) {
            onEarnedReward()
        }
        rewardedAd = null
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

// Selected Skin: ${skin.name}
private val SmartPublisherColors = ${
      skin.prefersDark
        ? `darkColorScheme(
    primary = Color(${skin.composePrimaryHex}),
    onPrimary = Color.White,
    background = Color(0xFF060A14),
    surface = Color(0xFF111A2E),
    surfaceVariant = Color(0xFF0C1322),
)`
        : `lightColorScheme(
    primary = Color(${skin.composePrimaryHex}),
    onPrimary = Color.White,
)`
    }

@Composable
fun SmartPublisherTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = SmartPublisherColors,
        content = content
    )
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.smartpublisher.app.ads.AdConfig
import com.smartpublisher.app.ads.AdSdkManager
import com.smartpublisher.app.ui.theme.SmartPublisherTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        AdSdkManager.initializeIfEnabled(this)
        setContent {
            SmartPublisherTheme {
                SmartPublisherRootScreen()
            }
        }
    }
}

@Composable
fun SmartPublisherRootScreen() {
    var selectedTab by remember { mutableIntStateOf(0) }
    var activeTarget by remember { mutableIntStateOf(50) }
    var dailyImpressions by remember { mutableIntStateOf(0) }
    var totalImpressions by remember { mutableIntStateOf(3009) }
    var sdkEnabled by remember { mutableStateOf(AdConfig.sdkEnabled) }
    var testMode by remember { mutableStateOf(AdConfig.testMode) }

    val context = LocalContext.current
    val activity = context as? Activity
    val targetOptions = listOf(50, 100, 500, 1000)

    Scaffold(
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Filled.BarChart, contentDescription = "Dasbor") },
                    label = { Text("Dasbor") }
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Filled.Book, contentDescription = "Konten") },
                    label = { Text("Konten") }
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Filled.Campaign, contentDescription = "Iklan") },
                    label = { Text("Iklan") }
                )
                NavigationBarItem(
                    selected = selectedTab == 3,
                    onClick = { selectedTab = 3 },
                    icon = { Icon(Icons.Filled.Settings, contentDescription = "Pengaturan") },
                    label = { Text("Pengaturan") }
                )
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Text(
                    text = "Smart Publisher",
                    style = MaterialTheme.typography.headlineSmall
                )
            }

            when (selectedTab) {
                0 -> {
                    item {
                        val progress = (dailyImpressions.toFloat() / activeTarget).coerceIn(0f, 1f)
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(
                                modifier = Modifier.padding(16.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Text("Target Impression", style = MaterialTheme.typography.titleMedium)
                                Text("Target Aktif: $activeTarget impressions · Harian: $dailyImpressions · Total: $totalImpressions")
                                LinearProgressIndicator(
                                    progress = { progress },
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Text("Pencapaian: \${(progress * 100).toInt()}%")
                                if (dailyImpressions >= activeTarget) {
                                    Text(
                                        text = "Notifikasi: Target $activeTarget impressions tercapai!",
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    targetOptions.forEach { option ->
                                        FilterChip(
                                            selected = activeTarget == option,
                                            onClick = { activeTarget = option },
                                            label = { Text("$option") }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                1 -> {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Menyeimbangkan Pengalaman Baca dan Monetisasi", style = MaterialTheme.typography.titleMedium)
                                Text("Artikel editorial disajikan dengan tata letak bersih dan banner non-intrusif dari SDK resmi.")
                            }
                        }
                    }
                    if (sdkEnabled) {
                        item {
                            AndroidView(
                                modifier = Modifier.fillMaxWidth(),
                                factory = { ctx ->
                                    AdSdkManager.createBannerView(ctx) {
                                        dailyImpressions += 1
                                        totalImpressions += 1
                                    } ?: android.view.View(ctx)
                                }
                            )
                        }
                    }
                }
                2 -> {
                    item {
                        Button(
                            onClick = {
                                if (activity != null) {
                                    AdSdkManager.loadVoluntaryRewardedAd(
                                        context = context,
                                        onReady = {
                                            AdSdkManager.showVoluntaryRewardedAd(activity, true) {
                                                dailyImpressions += 1
                                                totalImpressions += 1
                                            }
                                        },
                                        onUnavailable = {}
                                    )
                                }
                            }
                        ) {
                            Text("Putar Rewarded Ad Sukarela")
                        }
                    }
                }
                3 -> {
                    item {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Test Mode", modifier = Modifier.weight(1f))
                            Switch(
                                checked = testMode,
                                onCheckedChange = {
                                    testMode = it
                                    AdConfig.testMode = it
                                }
                            )
                        }
                    }
                    item {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Aktifkan SDK Iklan", modifier = Modifier.weight(1f))
                            Switch(
                                checked = sdkEnabled,
                                onCheckedChange = {
                                    sdkEnabled = it
                                    AdConfig.sdkEnabled = it
                                }
                            )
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
