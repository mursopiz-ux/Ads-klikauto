package com.smartpublisher.app.data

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
    val sdkEnabled: Boolean = true,
    val testMode: Boolean = true,
    val appId: String = AdConfig.TEST_APP_ID,
    val bannerUnitId: String = AdConfig.TEST_BANNER_UNIT_ID,
    val rewardedUnitId: String = AdConfig.TEST_REWARDED_UNIT_ID,
    val pendingSync: Boolean = false,
    val pendingCount: Int = 0,
    val syncStatusLabel: String = "Mode Lokal",
    val events: List<ImpressionEventItem> = emptyList()
)

/**
 * Mengelola persistensi lokal, antrean offline, dan sinkronisasi real-time
 * ke Cloud Firestore (users/{uid}/stats/current & impressionLogs) apabila
 * Firebase telah dikonfigurasi dengan google-services.json dan pengguna login.
 */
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
        val events = loadEventsFromPrefs()
        val pendingQueue = loadPendingQueue()
        return PublisherLocalSnapshot(
            activeTarget = prefs.getInt("activeTarget", 50),
            lastNotifiedTarget = prefs.getInt("lastNotifiedTarget", 0),
            dailyBannerImpressions = prefs.getInt("dailyBannerImpressions", 0),
            dailyRewardedCompletions = prefs.getInt("dailyRewardedCompletions", 0),
            totalBannerImpressions = prefs.getInt("totalBannerImpressions", 2855),
            totalRewardedCompletions = prefs.getInt("totalRewardedCompletions", 154),
            estimatedRevenueUsd = prefs.getFloat("estimatedRevenueUsd", 7.404f).toDouble(),
            sdkEnabled = prefs.getBoolean("sdkEnabled", true),
            testMode = prefs.getBoolean("testMode", true),
            appId = prefs.getString("appId", AdConfig.TEST_APP_ID) ?: AdConfig.TEST_APP_ID,
            bannerUnitId = prefs.getString("bannerUnitId", AdConfig.TEST_BANNER_UNIT_ID)
                ?: AdConfig.TEST_BANNER_UNIT_ID,
            rewardedUnitId = prefs.getString("rewardedUnitId", AdConfig.TEST_REWARDED_UNIT_ID)
                ?: AdConfig.TEST_REWARDED_UNIT_ID,
            pendingSync = prefs.getBoolean("pendingSync", false),
            pendingCount = pendingQueue.length(),
            syncStatusLabel = if (auth?.currentUser != null) "Terhubung Cloud" else "Mode Lokal",
            events = events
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
        val statsRef = db.collection("users").document(user.uid)
            .collection("stats").document("current")
        val logsRef = db.collection("users").document(user.uid)
            .collection("impressionLogs")
            .orderBy("createdAt", Query.Direction.DESCENDING)
            .limit(15)

        statsListener = statsRef.addSnapshotListener { snap, err ->
            if (err != null) {
                onStatusChanged("Gangguan Sinkronisasi")
                return@addSnapshotListener
            }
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
                    sdkEnabled = snap.getBoolean("sdkEnabled") ?: local.sdkEnabled,
                    testMode = snap.getBoolean("testMode") ?: local.testMode,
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
        statsListener?.remove()
        statsListener = null
        logsListener?.remove()
        logsListener = null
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
            onStatusChanged(
                if (!isOnline) "Offline · Disimpan Lokal" else "Mode Lokal",
                queue.length()
            )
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
        val statsRef = db.collection("users").document(user.uid).collection("stats").document("current")
        val payload = hashMapOf<String, Any>(
            "activeTarget" to snapshot.activeTarget,
            "lastNotifiedTarget" to snapshot.lastNotifiedTarget,
            "updatedAt" to FieldValue.serverTimestamp()
        )
        statsRef.update(payload)
            .addOnSuccessListener {
                prefs.edit().putBoolean("pendingSync", false).apply()
                onStatusChanged("Cloud Tersinkron Real-time")
            }
            .addOnFailureListener {
                onStatusChanged("Menunggu Sinkronisasi")
            }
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
        if (user == null || db == null) {
            onStatusChanged("Mode Lokal", queue.length())
            return
        }
        if (queue.length() == 0 && !snapshot.pendingSync) return

        onStatusChanged("Menyinkronkan Antrean...", queue.length())
        for (i in 0 until queue.length()) {
            val obj = queue.getJSONObject(i)
            val event = ImpressionEventItem(
                id = obj.optString("id", "log_${System.currentTimeMillis()}"),
                format = obj.optString("format", "banner"),
                placement = obj.optString("placement", "android_app"),
                adUnitId = obj.optString("adUnitId", AdConfig.TEST_BANNER_UNIT_ID),
                isTestMode = obj.optBoolean("isTestMode", true),
                estimatedRevenueUsd = obj.optDouble("estimatedRevenueUsd", 0.0),
                timestampLabel = obj.optString("timestampLabel", "")
            )
            pushLogOnly(db, user.uid, event)
        }

        val statsRef = db.collection("users").document(user.uid).collection("stats").document("current")
        val updates = hashMapOf<String, Any>(
            "activeTarget" to snapshot.activeTarget,
            "lastNotifiedTarget" to snapshot.lastNotifiedTarget,
            "activeDateKey" to todayDateKey(),
            "dailyBannerImpressions" to snapshot.dailyBannerImpressions,
            "dailyRewardedCompletions" to snapshot.dailyRewardedCompletions,
            "totalBannerImpressions" to snapshot.totalBannerImpressions,
            "totalRewardedCompletions" to snapshot.totalRewardedCompletions,
            "estimatedRevenueUsd" to snapshot.estimatedRevenueUsd,
            "updatedAt" to FieldValue.serverTimestamp()
        )
        statsRef.update(updates)
            .addOnSuccessListener {
                savePendingQueue(JSONArray())
                prefs.edit().putBoolean("pendingSync", false).apply()
                onStatusChanged("Cloud Tersinkron Real-time", 0)
            }
            .addOnFailureListener {
                onStatusChanged("Menunggu Sinkronisasi", queue.length())
            }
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

        val statsRef = db.collection("users").document(user.uid).collection("stats").document("current")
        val updates = hashMapOf<String, Any>(
            "activeDateKey" to todayDateKey(),
            "dailyBannerImpressions" to snapshot.dailyBannerImpressions,
            "dailyRewardedCompletions" to snapshot.dailyRewardedCompletions,
            "totalBannerImpressions" to snapshot.totalBannerImpressions,
            "totalRewardedCompletions" to snapshot.totalRewardedCompletions,
            "estimatedRevenueUsd" to snapshot.estimatedRevenueUsd,
            "lastNotifiedTarget" to snapshot.lastNotifiedTarget,
            "updatedAt" to FieldValue.serverTimestamp()
        )
        statsRef.update(updates)
            .addOnSuccessListener {
                onStatusChanged("Cloud Tersinkron Real-time", 0)
            }
            .addOnFailureListener {
                onStatusChanged("Menunggu Sinkronisasi", 0)
            }
    }

    private fun pushLogOnly(db: FirebaseFirestore, uid: String, event: ImpressionEventItem) {
        val safeId = event.id.replace(Regex("[^a-zA-Z0-9_-]"), "_").take(128)
        val safePlacement = event.placement.replace(Regex("[^a-zA-Z0-9_-]"), "_").take(80)
        val payload = hashMapOf(
            "uid" to uid,
            "format" to if (event.format == "rewarded") "rewarded" else "banner",
            "placement" to safePlacement,
            "adUnitId" to event.adUnitId,
            "isTestMode" to event.isTestMode,
            "estimatedRevenueUsd" to event.estimatedRevenueUsd,
            "verifiedByUser" to true,
            "createdAt" to FieldValue.serverTimestamp()
        )
        db.collection("users").document(uid)
            .collection("impressionLogs").document(safeId)
            .set(payload)
    }

    private fun loadPendingQueue(): JSONArray {
        val raw = prefs.getString("pendingQueueJson", "[]") ?: "[]"
        return try {
            JSONArray(raw)
        } catch (_: Exception) {
            JSONArray()
        }
    }

    private fun savePendingQueue(array: JSONArray) {
        prefs.edit().putString("pendingQueueJson", array.toString()).apply()
    }

    private fun loadEventsFromPrefs(): List<ImpressionEventItem> {
        val raw = prefs.getString("recentEventsJson", "[]") ?: "[]"
        return try {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.getJSONObject(i)
                    add(
                        ImpressionEventItem(
                            id = obj.optString("id"),
                            format = obj.optString("format", "banner"),
                            placement = obj.optString("placement", "android_app"),
                            adUnitId = obj.optString("adUnitId", AdConfig.TEST_BANNER_UNIT_ID),
                            isTestMode = obj.optBoolean("isTestMode", true),
                            estimatedRevenueUsd = obj.optDouble("estimatedRevenueUsd", 0.0),
                            timestampLabel = obj.optString("timestampLabel", "")
                        )
                    )
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun saveEventsToPrefs(events: List<ImpressionEventItem>) {
        val arr = JSONArray()
        events.take(15).forEach { arr.put(it.toJson()) }
        prefs.edit().putString("recentEventsJson", arr.toString()).apply()
    }

    private fun ImpressionEventItem.toJson(): JSONObject = JSONObject().apply {
        put("id", id)
        put("format", format)
        put("placement", placement)
        put("adUnitId", adUnitId)
        put("isTestMode", isTestMode)
        put("estimatedRevenueUsd", estimatedRevenueUsd)
        put("timestampLabel", timestampLabel)
    }

    private fun todayDateKey(): String =
        SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    private fun formatTime(date: Date): String =
        SimpleDateFormat("HH:mm:ss", Locale("id", "ID")).format(date)

    companion object {
        const val FIRESTORE_DATABASE_ID = "ai-studio-smartpublisher-53b5a0b5-50d5-49b0-9637-7a17a096c8a8"
    }
}
