package com.smartpublisher.app.network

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

/**
 * Memantau koneksi internet Wi-Fi maupun Data Seluler secara real-time
 * menggunakan ConnectivityManager agar aplikasi dapat memberi tahu pengguna
 * saat koneksi terputus dan memicu sinkronisasi otomatis saat tersambung kembali.
 */
class NetworkMonitor(context: Context) {
    private val connectivityManager =
        context.applicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    private val _state = MutableStateFlow(readCurrentState())
    val state: StateFlow<ConnectionState> = _state.asStateFlow()

    private val callback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            _state.value = readCurrentState()
        }

        override fun onLost(network: Network) {
            _state.value = readCurrentState()
        }

        override fun onCapabilitiesChanged(
            network: Network,
            networkCapabilities: NetworkCapabilities
        ) {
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
        try {
            connectivityManager.registerNetworkCallback(request, callback)
        } catch (_: Exception) {
            // Tetap aman apabila sistem membatasi callback
        }
    }

    fun stop() {
        try {
            connectivityManager.unregisterNetworkCallback(callback)
        } catch (_: Exception) {
            // Abaikan bila belum terdaftar
        }
    }

    fun readCurrentState(): ConnectionState {
        return try {
            val activeNetwork = connectivityManager.activeNetwork
            val caps = connectivityManager.getNetworkCapabilities(activeNetwork)
            val hasInternet = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true &&
                caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)

            val transport = when {
                !hasInternet -> "Offline"
                caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true -> "Wi-Fi"
                caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true -> "Data Seluler"
                else -> "Terhubung"
            }

            ConnectionState(
                isOnline = hasInternet,
                transportLabel = transport
            )
        } catch (_: Exception) {
            ConnectionState(isOnline = false, transportLabel = "Offline")
        }
    }
}
