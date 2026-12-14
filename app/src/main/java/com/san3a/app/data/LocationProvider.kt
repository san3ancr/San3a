package com.san3a.app.data

import android.annotation.SuppressLint
import android.content.Context
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeoutOrNull

class LocationProvider(private val context: Context) {

    private val client = LocationServices.getFusedLocationProviderClient(context)

    @SuppressLint("MissingPermission")
    suspend fun currentLocation(): Pair<Double, Double>? {
        return try {
            val location = withTimeoutOrNull(10_000L) {
                client.getCurrentLocation(Priority.PRIORITY_BALANCED_POWER_ACCURACY, null).await()
            } ?: withTimeoutOrNull(3_000L) {
                client.lastLocation.await()
            }

            location?.let { it.latitude to it.longitude }
        } catch (_: Exception) {
            null
        }
    }
}
