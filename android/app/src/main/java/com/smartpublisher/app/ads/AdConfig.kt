package com.smartpublisher.app.ads

/**
 * Konfigurasi Iklan Terpisah (Decoupled Ad Config).
 * Test Mode diaktifkan secara default selama pengembangan untuk memastikan
 * aplikasi tidak memakai ID iklan produksi saat pengujian.
 */
object AdConfig {
    var sdkEnabled: Boolean = true
    var testMode: Boolean = true

    const val TEST_APP_ID = "ca-app-pub-3940256099942544~3347511713"
    const val TEST_BANNER_UNIT_ID = "ca-app-pub-3940256099942544/6300978111"
    const val TEST_REWARDED_UNIT_ID = "ca-app-pub-3940256099942544/5224354917"

    var customAppId: String = TEST_APP_ID
    var customBannerUnitId: String = TEST_BANNER_UNIT_ID
    var customRewardedUnitId: String = TEST_REWARDED_UNIT_ID

    private val appIdRegex = Regex("^ca-app-pub-[0-9]{16}~[0-9]{10}$")
    private val unitIdRegex = Regex("^ca-app-pub-[0-9]{16}/[0-9]{10}$")

    fun activeBannerUnitId(): String =
        if (testMode) TEST_BANNER_UNIT_ID else customBannerUnitId

    fun activeRewardedUnitId(): String =
        if (testMode) TEST_REWARDED_UNIT_ID else customRewardedUnitId

    fun isValidAppId(value: String): Boolean = appIdRegex.matches(value.trim())

    fun isValidAdUnitId(value: String): Boolean = unitIdRegex.matches(value.trim())
}
