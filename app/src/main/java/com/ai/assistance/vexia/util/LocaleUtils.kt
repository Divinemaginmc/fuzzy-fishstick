package com.ai.assistance.vexia.util

import android.content.Context
import android.content.ContextWrapper
import android.content.res.Configuration
import android.os.Build
import android.os.LocaleList
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import com.ai.assistance.vexia.data.preferences.UserPreferencesManager
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking

/** Locale helpers that manage the app language settings. */
object LocaleUtils {

    object LanguageCodes {
        const val AUTO = "system"
        const val ENGLISH = "en"
        const val JAPANESE = "ja"
        const val KOREAN = "ko"
        const val SPANISH = "es"
        const val MALAY = "ms"
        const val INDONESIAN = "id"
        const val PORTUGUESE_BRAZIL = "pt-BR"
        const val ROMANIAN = "ro"
    }

    private val legacyLanguageCodeAliases =
            mapOf("pt" to LanguageCodes.PORTUGUESE_BRAZIL, "in" to LanguageCodes.INDONESIAN)

    /**
     * Language metadata.
     * @param code language code (for example en or pt-BR)
     * @param displayName name shown in the app UI
     * @param nativeName name of the language in that language
     */
    data class Language(val code: String, val displayName: String, val nativeName: String)

    private val supportedLanguages =
            listOf(
                    Language(LanguageCodes.AUTO, "Follow system", "Follow system"),
                    Language(LanguageCodes.ENGLISH, "English", "English"),
                    Language(LanguageCodes.JAPANESE, "Japanese", "日本語"),
                    Language(LanguageCodes.KOREAN, "Korean", "한국어"),
                    Language(LanguageCodes.SPANISH, "Spanish", "Español"),
                    Language(LanguageCodes.MALAY, "Malay", "Bahasa Melayu"),
                    Language(LanguageCodes.INDONESIAN, "Indonesian", "Bahasa Indonesia"),
                    Language(
                            LanguageCodes.PORTUGUESE_BRAZIL,
                            "Portuguese (Brazil)",
                            "Português (Brasil)"
                    ),
                    Language(LanguageCodes.ROMANIAN, "Romanian", "Română")
            )

    private val supportedLanguageCodes =
            supportedLanguages.map { it.code }.filter { it != LanguageCodes.AUTO }.toSet()

    /** Returns the languages offered in the app UI. */
    fun getSupportedLanguages(): List<Language> {
        return supportedLanguages
    }

    fun getLocaleForLanguageCode(languageCode: String, context: Context? = null): Locale {
        val resolvedCode =
                if (languageCode.isBlank() || languageCode == LanguageCodes.AUTO) {
                    context?.let(::getCurrentSystemLanguageCode)
                            ?: resolveSupportedLanguageCode(Locale.getDefault().toLanguageTag())
                } else {
                    resolveSupportedLanguageCode(languageCode)
                }

        return Locale.forLanguageTag(resolvedCode)
                .takeIf { it.language.isNotBlank() }
                ?: Locale(resolvedCode)
    }

    fun createLocaleOverrideConfiguration(locale: Locale): Configuration {
        // Keep this override sparse so window size and orientation continue to update.
        return Configuration().apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                setLocales(createPlatformLocaleList(locale))
            } else {
                @Suppress("DEPRECATION")
                setLocale(locale)
            }
        }
    }

    /**
     * Untranslated entries resolve against the default (English) resources, so a
     * single-locale list is enough for every supported language.
     */
    fun createCompatLocaleList(locale: Locale): LocaleListCompat {
        return LocaleListCompat.create(locale)
    }

    fun createPlatformLocaleList(locale: Locale): LocaleList {
        return LocaleList(locale)
    }

    fun setDefaultLocales(locale: Locale) {
        Locale.setDefault(locale)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            LocaleList.setDefault(createPlatformLocaleList(locale))
        }
    }

    /**
     * Returns a context that carries the current app language configuration.
     * Useful for singletons and services that hold an application context and
     * therefore would otherwise read stale localized resources.
     */
    fun getLocalizedContext(context: Context): Context {
        val lang = getCurrentLanguage(context)
        val locale = getLocaleForLanguageCode(lang, context)
        return context.createConfigurationContext(createLocaleOverrideConfiguration(locale))
    }

    /**
     * Returns the language currently configured for the app.
     * @return a language code such as en or pt-BR
     */
    fun getCurrentLanguage(context: Context): String {
        try {
            val savedLanguage =
                    UserPreferencesManager.getInstance(context).getCurrentLanguage()
            if (savedLanguage.isNotEmpty() && savedLanguage != LanguageCodes.AUTO) {
                return resolveSupportedLanguageCode(savedLanguage)
            }
        } catch (e: Exception) {
            AppLogger.e("LocaleUtils", "Failed to read the app language setting", e)
        }

        return getCurrentSystemLanguage(context)
    }

    /** Returns the language currently configured on the device. */
    private fun getCurrentSystemLanguage(context: Context): String {
        return getCurrentSystemLanguageCode(context)
    }

    /**
     * Applies a new app language.
     * @param languageCode a language code such as en or pt-BR
     */
    fun setAppLanguage(context: Context, languageCode: String) {

        try {
            val manager = UserPreferencesManager.getInstance(context)
            runBlocking(Dispatchers.IO) {
                manager.saveAppLanguage(languageCode)
            }
        } catch (e: Exception) {
            AppLogger.e("LocaleUtils", "Failed to save the app language setting: $languageCode", e)
        }

        // Resolve the locale for the requested language code
        val localeToSet = getLocaleForLanguageCode(languageCode, context)

        // Apply the new locale as the process default
        setDefaultLocales(localeToSet)

        // Apply the locale through the API that matches the running Android version
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            // Android 13+ applies the language through AppCompatDelegate
            val localeList = createCompatLocaleList(localeToSet)
            AppCompatDelegate.setApplicationLocales(localeList)
        } else {
            // Older Android versions apply the language through the resource configuration
            try {
                val config = Configuration(context.resources.configuration)

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    val localeList = createPlatformLocaleList(localeToSet)
                    config.setLocales(localeList)
                } else {
                    config.locale = localeToSet
                }

                // Update the context resource configuration
                @Suppress("DEPRECATION")
                context.resources.updateConfiguration(config, context.resources.displayMetrics)

                // Update the base context so running activities pick the change up
                try {
                    val ctx = context.applicationContext
                    if (ctx is ContextWrapper) {
                        val baseContext = ctx.baseContext
                        if (baseContext != null) {
                            @Suppress("DEPRECATION")
                            baseContext.resources.updateConfiguration(
                                config,
                                baseContext.resources.displayMetrics
                            )
                        }
                    }
                } catch (e: Exception) {
                    // Contexts that cannot be updated are left untouched
                }
            } catch (e: Exception) {
                // Configuration updates that fail are reported through the app logger only
            }
        }
    }

    private fun getCurrentSystemLocale(context: Context): Locale {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            context.resources.configuration.locales.get(0)
        } else {
            @Suppress("DEPRECATION")
            context.resources.configuration.locale
        }
    }

    private fun getCurrentSystemLanguageCode(context: Context): String {
        return resolveSupportedLanguageCode(getCurrentSystemLocale(context).toLanguageTag())
    }

    private fun normalizeStoredLanguageCode(languageCode: String): String {
        if (languageCode.isBlank() || languageCode == LanguageCodes.AUTO) {
            return languageCode
        }

        val normalizedCode = languageCode.replace("_", "-").replace("-r", "-")
        val canonicalCode =
                Locale.forLanguageTag(normalizedCode)
                        .takeIf { it.language.isNotBlank() }
                        ?.toLanguageTag()
                        ?.takeIf { it.isNotBlank() && it != "und" }
                        ?: normalizedCode
        return legacyLanguageCodeAliases[canonicalCode] ?: canonicalCode
    }

    private fun resolveSupportedLanguageCode(languageCode: String): String {
        val normalizedCode = normalizeStoredLanguageCode(languageCode)
        if (normalizedCode.isBlank() || normalizedCode == LanguageCodes.AUTO) {
            return normalizedCode
        }

        if (normalizedCode in supportedLanguageCodes) {
            return normalizedCode
        }

        val locale =
                Locale.forLanguageTag(normalizedCode)
                        .takeIf { it.language.isNotBlank() }
                        ?: return normalizedCode
        val language = locale.language.lowercase(Locale.ROOT)

        val languageOnlyMatch =
                supportedLanguageCodes.firstOrNull { it.equals(language, ignoreCase = true) }
        if (languageOnlyMatch != null) {
            return languageOnlyMatch
        }

        val sameLanguageVariants =
                supportedLanguageCodes.filter {
                    Locale.forLanguageTag(it).language.equals(language, ignoreCase = true)
                }
        if (sameLanguageVariants.size == 1) {
            return sameLanguageVariants.first()
        }

        return normalizedCode
    }
}
