package com.zixu.callator.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.zixu.callator.core.math.AngleMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "zixu_callator_prefs")

data class UserPrefs(
    val darkTheme: Boolean = true,
    val angleMode: AngleMode = AngleMode.DEG,
    val precision: Int = 10,
    val thousandsSeparator: Boolean = true,
    val scientificNotation: Boolean = true,
    val hapticsEnabled: Boolean = true
)

class PreferencesRepository(private val context: Context) {
    private object Keys {
        val DARK_THEME = booleanPreferencesKey("dark_theme")
        val ANGLE_MODE = stringPreferencesKey("angle_mode")
        val PRECISION = intPreferencesKey("precision")
        val THOUSANDS = booleanPreferencesKey("thousands_sep")
        val SCI_NOTATION = booleanPreferencesKey("scientific_notation")
        val HAPTICS = booleanPreferencesKey("haptics_enabled")
    }

    val prefsFlow: Flow<UserPrefs> = context.dataStore.data.map { p ->
        UserPrefs(
            darkTheme = p[Keys.DARK_THEME] ?: true,
            angleMode = runCatching { AngleMode.valueOf(p[Keys.ANGLE_MODE] ?: "DEG") }
                .getOrDefault(AngleMode.DEG),
            precision = p[Keys.PRECISION] ?: 10,
            thousandsSeparator = p[Keys.THOUSANDS] ?: true,
            scientificNotation = p[Keys.SCI_NOTATION] ?: true,
            hapticsEnabled = p[Keys.HAPTICS] ?: true
        )
    }

    suspend fun setDarkTheme(enabled: Boolean) {
        context.dataStore.edit { it[Keys.DARK_THEME] = enabled }
    }

    suspend fun setAngleMode(mode: AngleMode) {
        context.dataStore.edit { it[Keys.ANGLE_MODE] = mode.name }
    }

    suspend fun setPrecision(value: Int) {
        context.dataStore.edit { it[Keys.PRECISION] = value.coerceIn(2, 12) }
    }

    suspend fun setThousandsSeparator(enabled: Boolean) {
        context.dataStore.edit { it[Keys.THOUSANDS] = enabled }
    }

    suspend fun setHapticsEnabled(enabled: Boolean) {
        context.dataStore.edit { it[Keys.HAPTICS] = enabled }
    }
}
