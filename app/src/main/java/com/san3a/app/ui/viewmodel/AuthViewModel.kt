package com.san3a.app.ui.viewmodel

import android.app.Activity
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.FirebaseException
import com.google.firebase.auth.PhoneAuthCredential
import com.google.firebase.auth.PhoneAuthProvider
import com.san3a.app.BuildConfig
import com.san3a.app.data.AuthRepository
import com.san3a.app.data.GoogleSignInHelper
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

enum class AuthStep { PHONE, CODE }

class AuthViewModel : ViewModel() {

    private val repo = AuthRepository()

    private val _phone = MutableStateFlow("+966")
    val phone: StateFlow<String> = _phone.asStateFlow()

    private val _code = MutableStateFlow("")
    val code: StateFlow<String> = _code.asStateFlow()

    private val _step = MutableStateFlow(AuthStep.PHONE)
    val step: StateFlow<AuthStep> = _step.asStateFlow()

    private val _error = MutableStateFlow<String?>(null)
    val error: StateFlow<String?> = _error.asStateFlow()

    private val _busy = MutableStateFlow(false)
    val busy: StateFlow<Boolean> = _busy.asStateFlow()

    private var verificationId: String? = null

    fun onPhoneChange(value: String) {
        _phone.value = value.filter { it == '+' || it.isDigit() }.take(15)
        _error.value = null
    }

    fun onCodeChange(value: String) {
        _code.value = value.filter { it.isDigit() }.take(6)
        _error.value = null
    }

    fun backToPhone() {
        _step.value = AuthStep.PHONE
        _code.value = ""
        verificationId = null
        _error.value = null
    }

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

    fun sendCode(activity: Activity) {
        val number = _phone.value.trim()
        if (number.length < 10) {
            _error.value = "أدخل رقم هاتف صحيح بصيغة دولية مثل: +9665xxxxxxxx"
            return
        }
        _busy.value = true
        _error.value = null
        _code.value = ""
        verificationId = null
        try {
            repo.startVerification(activity, number, object : PhoneAuthProvider.OnVerificationStateChangedCallbacks() {
                override fun onVerificationCompleted(credential: PhoneAuthCredential) {
                    viewModelScope.launch {
                        try {
                            repo.signInWithCredential(credential).await()
                        } catch (e: Exception) {
                            _error.value = e.localizedMessage ?: "فشل التحقق التلقائي"
                        } finally {
                            _busy.value = false
                        }
                    }
                }

                override fun onVerificationFailed(e: FirebaseException) {
                    _busy.value = false
                    _error.value = e.localizedMessage ?: "تعذر إرسال رمز التحقق"
                }

                override fun onCodeSent(id: String, token: PhoneAuthProvider.ForceResendingToken) {
                    _busy.value = false
                    verificationId = id
                    _step.value = AuthStep.CODE
                }
            })
        } catch (e: Exception) {
            _busy.value = false
            _error.value = e.localizedMessage ?: "تعذر بدء التحقق من رقم الهاتف"
        }
    }

    fun verifyCode() {
        val id = verificationId
        if (id == null) {
            _error.value = "لم يتم إرسال رمز بعد. أعد المحاولة."
            return
        }
        if (_code.value.length < 6) {
            _error.value = "أدخل رمز التحقق المكون من 6 أرقام"
            return
        }
        _busy.value = true
        _error.value = null
        viewModelScope.launch {
            try {
                repo.signInWithCode(id, _code.value.trim()).await()
            } catch (e: Exception) {
                _error.value = e.localizedMessage ?: "رمز التحقق غير صحيح"
            } finally {
                _busy.value = false
            }
        }
    }
}
