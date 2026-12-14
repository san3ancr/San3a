package com.san3a.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.functions.FirebaseFunctions
import com.san3a.app.data.AuthRepository
import com.san3a.app.data.UserProfile
import com.san3a.app.data.UserRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class ProfileViewModel : ViewModel() {

    private val repo = UserRepository()
    private val auth = AuthRepository()
    private val functions: FirebaseFunctions = FirebaseFunctions.getInstance()

    private val _busy = MutableStateFlow(false)
    val busy: StateFlow<Boolean> = _busy.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    fun clearError() {
        _error.value = null
    }

    fun toggleAvailability(profile: UserProfile) {
        viewModelScope.launch {
            runCatching { repo.updateAvailability(profile.uid, !profile.available) }
                .onFailure { _error.value = it.localizedMessage ?: "تعذر تحديث حالة التوفر" }
        }
    }

    fun signOut() {
        auth.signOut()
    }

    fun deleteAccount(onDeleted: () -> Unit = {}) {
        if (_busy.value) return
        val user = auth.currentUser()
        if (user == null) {
            _error.value = "لا يوجد مستخدم مسجل حالياً"
            return
        }
        viewModelScope.launch {
            _busy.value = true
            _error.value = null
            try {
                // Prefer server-side deletion (Auth + Firestore + subcollections) via callable function.
                // The Cloud Function "deleteAccount" must be deployed server-side.
                functions.getHttpsCallable("deleteAccount").call().await()

                // Ensure local auth state is cleared after server-side deletion.
                runCatching { auth.signOut() }
                onDeleted()
            } catch (e: Exception) {
                // Important: do NOT delete Firestore/Auth separately here to avoid inconsistent state.
                _error.value = e.localizedMessage
                    ?: "تعذر حذف الحساب حالياً. تأكد من اتصالك وأن وظيفة deleteAccount منشورة، ثم أعد المحاولة."
            } finally {
                _busy.value = false
            }
        }
    }
}
