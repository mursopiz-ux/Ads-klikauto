package com.smartpublisher.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

enum class AppSkin(val label: String, val accent: Color) {
    OBSIDIAN("Obsidian Blue", Color(0xFF38BDF8)),
    COBALT("Biru Kobalt", Color(0xFF2563EB)),
    EMERALD("Zamrud Finansial", Color(0xFF059669)),
    AMBER("Amber Hangat", Color(0xFFD97706)),
    INDIGO("Indigo Editorial", Color(0xFF4F46E5))
}

@Composable
fun SmartPublisherTheme(
    skin: AppSkin = AppSkin.OBSIDIAN,
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val scheme = if (darkTheme) {
        darkColorScheme(
            primary = skin.accent,
            onPrimary = Color(0xFF060A14),
            primaryContainer = Color(0xFF162A56),
            onPrimaryContainer = Color(0xFFE0F2FE),
            background = Color(0xFF060A14),
            onBackground = Color(0xFFF1F5F9),
            surface = Color(0xFF0C1322),
            onSurface = Color(0xFFF1F5F9),
            surfaceVariant = Color(0xFF111A2E),
            onSurfaceVariant = Color(0xFF94A3B8)
        )
    } else {
        lightColorScheme(
            primary = skin.accent,
            onPrimary = Color.White,
            background = Color(0xFFF8FAFC),
            surface = Color.White,
            surfaceVariant = Color(0xFFF1F5F9)
        )
    }

    MaterialTheme(
        colorScheme = scheme,
        content = content
    )
}
