package com.san3a.app.data

fun normalizePhone(raw: String): String {
    val trimmed = raw.trim()
    if (trimmed.isEmpty()) return ""
    val digits = trimmed.filter { it.isDigit() }
    return if (trimmed.startsWith("+")) "+$digits" else digits
}

/**
 * Produces the canonical id used by the `contactKeys` collection. The same
 * normalization is used by the web app and must stay in sync with it.
 */
fun normalizePhoneKey(raw: String): String {
    var digits = normalizePhone(raw).filter { it.isDigit() }
    when {
        digits.startsWith("00213") -> digits = digits.removePrefix("00")
        digits.startsWith("00") -> digits = digits.removePrefix("00")
    }
    if (digits.length == 10 && digits.startsWith("0")) {
        digits = "213" + digits.substring(1)
    }
    if (digits.length == 9 && digits[0] in '5'..'7') {
        digits = "213$digits"
    }
    return when {
        Regex("^213[567]\\d{8}$").matches(digits) -> digits
        digits.length in 8..15 -> digits
        else -> ""
    }
}
