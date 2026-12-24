package com.zixu.callator.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val AmoledBlack = Color(0xFF000000)
val SurfaceDark = Color(0xFF080A0E)
val KeyDark = Color(0xFF14171E)
val SciKeyDark = Color(0xFF0E1117)
val AccentBlue = Color(0xFF2E9BFF)
val AccentBlueLight = Color(0xFF0066CC)
val TextPrimaryDark = Color(0xFFF4F7FB)
val TextMutedDark = Color(0xFF94A3B8)

private val ZixuDarkColors = darkColorScheme(
    primary = AccentBlue,
    onPrimary = Color.Black,
    background = AmoledBlack,
    onBackground = TextPrimaryDark,
    surface = SurfaceDark,
    onSurface = TextPrimaryDark,
    surfaceVariant = KeyDark,
    onSurfaceVariant = TextMutedDark
)

private val ZixuLightColors = lightColorScheme(
    primary = AccentBlueLight,
    onPrimary = Color.White,
    background = Color(0xFFF6F8FB),
    onBackground = Color(0xFF0B1220),
    surface = Color.White,
    onSurface = Color(0xFF0B1220),
    surfaceVariant = Color(0xFFEDF1F7),
    onSurfaceVariant = Color(0xFF475569)
)

@Composable
fun ZixuCallatorTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) ZixuDarkColors else ZixuLightColors,
        content = content
    )
}
