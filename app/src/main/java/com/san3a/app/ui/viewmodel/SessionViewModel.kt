package com.san3a.app.ui.viewmodel

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.san3a.app.data.AuthRepository
import com.san3a.app.data.UserProfile
import com.san3a.app.data.UserRepository
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed interface SessionState {
    data object Loading : SessionState
    data object LoggedOut : SessionState
    data class NeedsProfile(val uid: String, val phone: String) : SessionState
    data class Ready(val profile: UserProfile) : SessionState
}

class SessionViewModel(application: Application) : AndroidViewModel(application) {

    private val authRepo = AuthRepository()
    private val userRepo = UserRepository()

    private val _state = MutableStateFlow<SessionState>(SessionState.Loading)
    val state: StateFlow<SessionState> = _state.asStateFlow()

    private var profileJob: Job? = null

    init {
        viewModelScope.launch {
            authRepo.authStateFlow().collect { user ->
                profileJob?.cancel()
                if (user == null) {
                    _state.value = SessionState.LoggedOut
                } else {
                    _state.value = SessionState.Loading
                    profileJob = viewModelScope.launch {
                        userRepo.observeProfile(user.uid).collect { profile ->
                            val hasProfile = profile != null && profile.name.isNotBlank()
                            _state.value = if (hasProfile) {
                                SessionState.Ready(profile!!)
                            } else {
                                SessionState.NeedsProfile(user.uid, user.phoneNumber.orEmpty())
                            }

                            // Upload pending FCM token only after a real profile exists.
                            if (hasProfile) {
                                val prefs = getApplication<Application>()
                                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                                val pending = prefs.getString(PENDING_FCM_TOKEN_KEY, null)
                                if (!pending.isNullOrBlank()) {
                                    val uploaded = runCatching {
                                        userRepo.updateFcmToken(user.uid, pending)
                                    }.getOrDefault(false)
                                    if (uploaded) {
                                        prefs.edit().remove(PENDING_FCM_TOKEN_KEY).apply()
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    fun signOut() {
        authRepo.signOut()
    }

    companion object {
        private const val PREFS_NAME = "san3a_prefs"
        private const val PENDING_FCM_TOKEN_KEY = "pending_fcm_token"
    }
}
