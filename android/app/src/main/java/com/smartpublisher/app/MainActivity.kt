package com.smartpublisher.app

import android.app.Activity
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material.icons.filled.WifiOff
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
            var activeSkin by remember { mutableStateOf(AppSkin.OBSIDIAN) }
            var darkTheme by remember { mutableStateOf(true) }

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

    var appIdInput by remember { mutableStateOf(snapshot.appId) }
    var bannerUnitInput by remember { mutableStateOf(snapshot.bannerUnitId) }
    var rewardedUnitInput by remember { mutableStateOf(snapshot.rewardedUnitId) }

    // Sinkronisasi otomatis saat koneksi internet kembali tersedia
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

    DisposableEffect(Unit) {
        onDispose { repository.stopRealtimeSync() }
    }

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

        if (reachedNow) {
            targetBannerVisible = true
        }

        val event = ImpressionEventItem(
            id = "imp_${System.currentTimeMillis()}",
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
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Header & Indikator Online / Offline
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "Smart Publisher",
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = syncStatus,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Icon(
                            imageVector = if (connectionState.isOnline) Icons.Filled.Wifi else Icons.Filled.WifiOff,
                            contentDescription = null,
                            tint = if (connectionState.isOnline) Color(0xFF10B981) else Color(0xFFF59E0B)
                        )
                        Text(
                            text = if (connectionState.isOnline) "Online (${connectionState.transportLabel})" else "Offline",
                            style = MaterialTheme.typography.labelLarge,
                            color = if (connectionState.isOnline) Color(0xFF10B981) else Color(0xFFF59E0B)
                        )
                    }
                }
            }

            // Pesan koneksi terputus (aplikasi tetap berjalan tanpa crash)
            if (!connectionState.isOnline) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF451A03)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "Koneksi internet terputus. Aplikasi tetap berjalan dengan penyimpanan lokal (${pendingCount} antrean) dan akan sinkron otomatis saat internet kembali.",
                            modifier = Modifier.padding(14.dp),
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFFFEF3C7)
                        )
                    }
                }
            }

            if (targetBannerVisible) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp).fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Target ${snapshot.activeTarget} tayangan tercapai hari ini!",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.weight(1f)
                            )
                            TextButton(onClick = { targetBannerVisible = false }) {
                                Text("Tutup")
                            }
                        }
                    }
                }
            }

            when (selectedTab) {
                0 -> {
                    // Dashboard KPIs
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Ringkasan Publisher", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text("Total Tayangan: $totalImpressions  ·  Hari Ini: $dailyTotal")
                                Text("Estimasi Pendapatan: $${String.format(Locale.US, "%.2f", snapshot.estimatedRevenueUsd)}")
                                Text("Status Integrasi Iklan: ${if (snapshot.sdkEnabled) (if (snapshot.testMode) "SDK Aktif · Test Ads Resmi" else "SDK Aktif · Unit Kustom") else "SDK Nonaktif"}")
                            }
                        }
                    }

                    // Target Impression Card (50, 100, 500, 1.000)
                    item {
                        val progress = (dailyTotal.toFloat() / snapshot.activeTarget).coerceIn(0f, 1f)
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text("Target Impression", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text("Target Aktif: ${snapshot.activeTarget} tayangan · Aktual Hari Ini: $dailyTotal · Total: $totalImpressions")
                                LinearProgressIndicator(
                                    progress = { progress },
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Text("Pencapaian: ${(progress * 100).toInt()}%")
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    targetOptions.forEach { option ->
                                        FilterChip(
                                            selected = snapshot.activeTarget == option,
                                            onClick = {
                                                val updated = snapshot.copy(activeTarget = option)
                                                snapshot = updated
                                                repository.syncTargetOrConfig(updated, connectionState.isOnline) { syncStatus = it }
                                            },
                                            label = { Text("$option") }
                                        )
                                    }
                                }
                                Text(
                                    text = "Target tayangan hanya untuk memantau performa dan tidak menjanjikan besaran pendapatan.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }

                    // Riwayat Aktivitas & Tayangan
                    item {
                        Text("Riwayat Aktivitas SDK", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    }
                    if (snapshot.events.isEmpty()) {
                        item {
                            Text(
                                text = "Belum ada tayangan SDK baru pada sesi ini. Buka tab Konten atau Iklan untuk menguji Test Ads resmi.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    } else {
                        items(snapshot.events.take(6)) { ev ->
                            Card(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.padding(12.dp).fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(if (ev.format == "rewarded") "Rewarded Ad" else "Banner Ad", fontWeight = FontWeight.SemiBold)
                                        Text("${ev.placement} · ${ev.timestampLabel}", style = MaterialTheme.typography.bodySmall)
                                    }
                                    Text("+$${String.format(Locale.US, "%.4f", ev.estimatedRevenueUsd)}")
                                }
                            }
                        }
                    }
                }

                1 -> {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Konten Editorial Publisher", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text("Menyeimbangkan kenyamanan pembaca dan monetisasi etis sesuai kebijakan jaringan iklan resmi tanpa auto-click atau penempatan menipu.")
                            }
                        }
                    }
                    if (snapshot.sdkEnabled && connectionState.isOnline) {
                        item {
                            AndroidView(
                                modifier = Modifier.fillMaxWidth(),
                                factory = { ctx ->
                                    AdSdkManager.createBannerView(
                                        context = ctx,
                                        onImpression = { unitId ->
                                            handleVerifiedImpression("banner", "content_footer", unitId)
                                        }
                                    ) ?: android.view.View(ctx)
                                }
                            )
                        }
                    } else {
                        item {
                            Text(
                                text = if (!snapshot.sdkEnabled) "SDK iklan sedang nonaktif. Konten tetap dapat dibaca penuh." else "Offline: slot iklan disembunyikan sementara dan konten tetap dapat dibaca.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                2 -> {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                Text("Pusat Iklan Resmi (Test Ads)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Text("Rewarded Ad hanya diputar atas pilihan sukarela pengguna. Penghitungan tayangan menunggu callback resmi SDK.")
                                Button(
                                    enabled = connectionState.isOnline && snapshot.sdkEnabled,
                                    onClick = {
                                        if (activity != null) {
                                            statusBannerMessage = "Memuat Rewarded Ad uji coba..."
                                            AdSdkManager.loadVoluntaryRewardedAd(
                                                context = context,
                                                onReady = {
                                                    statusBannerMessage = null
                                                    AdSdkManager.showVoluntaryRewardedAd(
                                                        activity = activity,
                                                        userConfirmed = true,
                                                        onEarnedReward = { unitId ->
                                                            handleVerifiedImpression("rewarded", "ads_center_voluntary", unitId)
                                                            statusBannerMessage = "Tayangan Rewarded Ad resmi tercatat."
                                                        }
                                                    )
                                                },
                                                onUnavailable = { err ->
                                                    statusBannerMessage = "Iklan belum tersedia: $err"
                                                }
                                            )
                                        }
                                    }
                                ) {
                                    Text("Putar Rewarded Ad Sukarela")
                                }
                                statusBannerMessage?.let {
                                    Text(it, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                }

                3 -> {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Icon(
                                        imageVector = if (repository.isFirebaseAvailable()) Icons.Filled.Cloud else Icons.Filled.CloudOff,
                                        contentDescription = null
                                    )
                                    Text("Status Firebase & Cloud Sync", fontWeight = FontWeight.SemiBold)
                                }
                                Text(
                                    text = if (repository.currentUserEmail() != null) {
                                        "Akun: ${repository.currentUserEmail()} · $syncStatus"
                                    } else {
                                        "Status: $syncStatus (Tambahkan google-services.json untuk autentikasi & Cloud Firestore Android)"
                                    },
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                        }
                    }
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text("Skin Tampilan & Tema", fontWeight = FontWeight.SemiBold)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    AppSkin.entries.take(3).forEach { skin ->
                                        FilterChip(
                                            selected = activeSkin == skin,
                                            onClick = { onSelectSkin(skin) },
                                            label = { Text(skin.label) }
                                        )
                                    }
                                }
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text("Mode Gelap", modifier = Modifier.weight(1f))
                                    Switch(checked = darkTheme, onCheckedChange = { onToggleTheme() })
                                }
                            }
                        }
                    }
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text("Konfigurasi SDK Iklan", fontWeight = FontWeight.SemiBold)
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text("Test Mode Resmi (Wajib saat Dev)", modifier = Modifier.weight(1f))
                                    Switch(
                                        checked = snapshot.testMode,
                                        onCheckedChange = {
                                            AdConfig.testMode = it
                                            val updated = snapshot.copy(testMode = it)
                                            snapshot = updated
                                            repository.saveLocal(updated)
                                        }
                                    )
                                }
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text("Aktifkan SDK Iklan", modifier = Modifier.weight(1f))
                                    Switch(
                                        checked = snapshot.sdkEnabled,
                                        onCheckedChange = {
                                            AdConfig.sdkEnabled = it
                                            val updated = snapshot.copy(sdkEnabled = it)
                                            snapshot = updated
                                            repository.saveLocal(updated)
                                        }
                                    )
                                }
                                OutlinedTextField(
                                    value = appIdInput,
                                    onValueChange = { appIdInput = it },
                                    label = { Text("App ID") },
                                    modifier = Modifier.fillMaxWidth(),
                                    singleLine = true
                                )
                                OutlinedTextField(
                                    value = bannerUnitInput,
                                    onValueChange = { bannerUnitInput = it },
                                    label = { Text("Banner Ad Unit ID") },
                                    modifier = Modifier.fillMaxWidth(),
                                    singleLine = true
                                )
                                OutlinedTextField(
                                    value = rewardedUnitInput,
                                    onValueChange = { rewardedUnitInput = it },
                                    label = { Text("Rewarded Ad Unit ID") },
                                    modifier = Modifier.fillMaxWidth(),
                                    singleLine = true
                                )
                                Button(
                                    onClick = {
                                        if (AdConfig.isValidAppId(appIdInput) &&
                                            AdConfig.isValidAdUnitId(bannerUnitInput) &&
                                            AdConfig.isValidAdUnitId(rewardedUnitInput)
                                        ) {
                                            AdConfig.customAppId = appIdInput.trim()
                                            AdConfig.customBannerUnitId = bannerUnitInput.trim()
                                            AdConfig.customRewardedUnitId = rewardedUnitInput.trim()
                                            val updated = snapshot.copy(
                                                appId = appIdInput.trim(),
                                                bannerUnitId = bannerUnitInput.trim(),
                                                rewardedUnitId = rewardedUnitInput.trim()
                                            )
                                            snapshot = updated
                                            repository.saveLocal(updated)
                                            statusBannerMessage = "Konfigurasi Ad Unit tersimpan."
                                        } else {
                                            statusBannerMessage = "Format App ID atau Ad Unit ID tidak valid."
                                        }
                                    }
                                ) {
                                    Text("Simpan Ad Unit")
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
