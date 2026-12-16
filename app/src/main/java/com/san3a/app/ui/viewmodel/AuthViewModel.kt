package com.san3a.app.ui.viewmodel

import android.app.Activity
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.san3a.app.BuildConfig
import com.san3a.app.data.AuthRepository
import com.san3a.app.data.GoogleSignInHelper
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class AuthViewModel : ViewModel() {

    private val repo = AuthRepository()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    private val _busy = MutableStateFlow(false)
    val busy: StateFlow<Boolean> = _busy.asStateFlow()

    fun signInWithGoogle(activity: Activity) {
        val webClientId = resolveWebClientId(activity)
        if (webClientId.isBlank()) {
            _error.value = "معرّف Google Web Client غير مضبوط (GOOGLE_WEB_CLIENT_ID)."
            return
        }
        _busy.value = true
        _error.value = null
        viewModelScope.launch {
            try {
                val idToken = GoogleSignInHelper(activity).getIdToken(webClientId)
                repo.signInWithGoogleIdToken(idToken).await()
            } catch (e: Exception) {
                _error.value = e.localizedMessage ?: "فشل تسجيل الدخول عبر Google"
            } finally {
                _busy.value = false
            }
        }
    }

    private fun resolveWebClientId(activity: Activity): String {
        if (BuildConfig.GOOGLE_WEB_CLIENT_ID.isNotBlank()) {
            return BuildConfig.GOOGLE_WEB_CLIENT_ID
        }
        return try {
            val resId = activity.resources.getIdentifier(
                "default_web_client_id", "string", activity.packageName
            )
            if (resId != 0) activity.getString(resId) else ""
        } catch (e: Exception) {
            ""
        }
    }
}
