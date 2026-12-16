package com.san3a.app.data

enum class UserRole(val value: String) {
    CRAFTSMAN("craftsman"),
    CUSTOMER("customer");

    companion object {
        fun from(value: String?): UserRole =
            entries.firstOrNull { it.value == value } ?: CUSTOMER
    }
}

data class UserProfile(
    val uid: String = "",
    val name: String = "",
    val phone: String = "",
    val whatsapp: String = "",
    val phoneKey: String = "",
    val whatsappKey: String = "",
    val role: String = UserRole.CUSTOMER.value,
    val craft: String = "",
    val region: String = "",
    val available: Boolean = true,
    val createdAt: Long = 0L,
    val ratingSum: Long = 0L,
    val ratingCount: Long = 0L,
    val experienceYears: Long = 0L,
    val latitude: Double = 0.0,
    val longitude: Double = 0.0
) {
    val isCraftsman: Boolean get() = role == UserRole.CRAFTSMAN.value

    val ratingAvg: Double
        get() = if (ratingCount > 0) ratingSum.toDouble() / ratingCount.toDouble() else 0.0

    val hasLocation: Boolean get() = latitude != 0.0 || longitude != 0.0
}

object ExperienceOptions {
    val years: List<Long> = (0..20).map { it.toLong() } + 21L

    fun label(value: Long): String = when (value) {
        0L -> "أقل من سنة"
        1L -> "سنة واحدة"
        2L -> "سنتان"
        21L -> "أكثر من 20 سنة"
        in 3L..20L -> "$value سنوات"
        else -> "$value سنة"
    }

    fun fromLabel(label: String): Long =
        years.firstOrNull { label(it) == label } ?: 0L
}

data class Review(
    val userId: String = "",
    val userName: String = "",
    val rating: Int = 0,
    val comment: String = "",
    val createdAt: Long = 0L
)

object Crafts {
    val list = listOf(
        "سبّاك",
        "كهربائي",
        "نجّار",
        "حداد",
        "خيّاط",
        "حلاق",
        "ميكانيكي سيارات",
        "دهّان",
        "بنّاء",
        "فني تكييف وتبريد",
        "فني أجهزة كهربائية",
        "تنظيف منازل",
        "نقل أثاث",
        "جبس وديكور",
        "تركيب كاميرات مراقبة",
        "فني كمبيوتر وشبكات"
    )
}

data class Wilaya(val code: String, val name: String)

object Wilayas {
    val list: List<Wilaya> = listOf(
        Wilaya("01", "أدرار"),
        Wilaya("02", "الشلف"),
        Wilaya("03", "الأغواط"),
        Wilaya("04", "أم البواقي"),
        Wilaya("05", "باتنة"),
        Wilaya("06", "بجاية"),
        Wilaya("07", "بسكرة"),
        Wilaya("08", "بشار"),
        Wilaya("09", "البليدة"),
        Wilaya("10", "البويرة"),
        Wilaya("11", "تمنراست"),
        Wilaya("12", "تبسة"),
        Wilaya("13", "تلمسان"),
        Wilaya("14", "تيارت"),
        Wilaya("15", "تيزي وزو"),
        Wilaya("16", "الجزائر"),
        Wilaya("17", "الجلفة"),
        Wilaya("18", "جيجل"),
        Wilaya("19", "سطيف"),
        Wilaya("20", "سعيدة"),
        Wilaya("21", "سكيكدة"),
        Wilaya("22", "سيدي بلعباس"),
        Wilaya("23", "عنابة"),
        Wilaya("24", "قالمة"),
        Wilaya("25", "قسنطينة"),
        Wilaya("26", "المدية"),
        Wilaya("27", "مستغانم"),
        Wilaya("28", "المسيلة"),
        Wilaya("29", "معسكر"),
        Wilaya("30", "ورقلة"),
        Wilaya("31", "وهران"),
        Wilaya("32", "البيض"),
        Wilaya("33", "إليزي"),
        Wilaya("34", "برج بوعريريج"),
        Wilaya("35", "بومرداس"),
        Wilaya("36", "الطارف"),
        Wilaya("37", "تندوف"),
        Wilaya("38", "تيسمسيلت"),
        Wilaya("39", "الوادي"),
        Wilaya("40", "خنشلة"),
        Wilaya("41", "سوق أهراس"),
        Wilaya("42", "تيبازة"),
        Wilaya("43", "ميلة"),
        Wilaya("44", "عين الدفلى"),
        Wilaya("45", "النعامة"),
        Wilaya("46", "عين تموشنت"),
        Wilaya("47", "غرداية"),
        Wilaya("48", "غليزان"),
        Wilaya("49", "تيميمون"),
        Wilaya("50", "برج باجي مختار"),
        Wilaya("51", "أولاد جلال"),
        Wilaya("52", "بني عباس"),
        Wilaya("53", "عين صالح"),
        Wilaya("54", "عين قزام"),
        Wilaya("55", "تقرت"),
        Wilaya("56", "جانت"),
        Wilaya("57", "المغير"),
        Wilaya("58", "المنيعة"),
    )

    val names: List<String> = list.map { it.name }

    fun label(region: String): String {
        val found = list.firstOrNull { it.name == region }
        return if (found != null) "${found.code} - ${found.name}" else region
    }
}

// Backward-compatible alias used by older code paths.
object Regions {
    val list: List<String> = Wilayas.names
}
