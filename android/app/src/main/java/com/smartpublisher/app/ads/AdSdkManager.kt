package com.smartpublisher.app.ads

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

/**
 * Pengelola SDK Iklan Resmi (Google Mobile Ads).
 * Tayangan hanya dihitung dari callback resmi SDK (onAdImpression / onUserEarnedReward).
 * Tidak ada klik otomatis, fake impression, atau pemaksaan refresh.
 */
object AdSdkManager {
    private var rewardedAd: RewardedAd? = null
    private var initialized = false

    fun initializeIfEnabled(context: Context) {
        if (!AdConfig.sdkEnabled || initialized) return
        try {
            MobileAds.initialize(context.applicationContext) {
                initialized = true
            }
        } catch (_: Exception) {
            // Aplikasi tetap berjalan aman meskipun SDK belum diinisialisasi
        }
    }

    fun createBannerView(
        context: Context,
        onImpression: (adUnitId: String) -> Unit,
        onFailed: (String) -> Unit = {}
    ): AdView? {
        if (!AdConfig.sdkEnabled) return null
        val activeUnit = AdConfig.activeBannerUnitId()
        return AdView(context).apply {
            setAdSize(AdSize.BANNER)
            adUnitId = activeUnit
            adListener = object : AdListener() {
                override fun onAdImpression() {
                    onImpression(activeUnit)
                }

                override fun onAdFailedToLoad(error: LoadAdError) {
                    onFailed(error.message)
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
            onUnavailable("SDK iklan sedang dinonaktifkan. Aplikasi tetap berjalan dalam mode aman.")
            return
        }
        val activeUnit = AdConfig.activeRewardedUnitId()
        val request = AdRequest.Builder().build()
        RewardedAd.load(
            context,
            activeUnit,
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
        onEarnedReward: (adUnitId: String) -> Unit,
        onNotReady: () -> Unit = {}
    ) {
        if (!AdConfig.sdkEnabled || !userConfirmed) return
        val ad = rewardedAd
        if (ad == null) {
            onNotReady()
            return
        }
        val activeUnit = AdConfig.activeRewardedUnitId()
        ad.show(activity) {
            onEarnedReward(activeUnit)
        }
        rewardedAd = null
    }
}
