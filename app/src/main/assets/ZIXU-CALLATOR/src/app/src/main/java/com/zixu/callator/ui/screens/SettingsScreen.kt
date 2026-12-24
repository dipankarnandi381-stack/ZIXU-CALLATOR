package com.zixu.callator.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zixu.callator.ui.state.CalculatorViewModel

@Composable
fun SettingsScreen(vm: CalculatorViewModel, modifier: Modifier = Modifier) {
    val prefs by vm.prefs.collectAsState()
    val state by vm.uiState.collectAsState()

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Text("Settings", fontSize = 22.sp, fontWeight = FontWeight.SemiBold)

        SettingRow("AMOLED Dark Mode", prefs.darkTheme) { vm.toggleTheme() }
        SettingRow("Thousands Separators", prefs.thousandsSeparator) { vm.setThousandsSeparator(it) }
        SettingRow("Haptic Feedback", prefs.hapticsEnabled) { vm.setHaptics(it) }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("History (${state.history.size})", color = MaterialTheme.colorScheme.onBackground)
            Button(onClick = { vm.clearHistory() }, enabled = state.history.isNotEmpty()) {
                Text("Clear History")
            }
        }
    }
}

@Composable
private fun SettingRow(label: String, checked: Boolean, onToggle: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, color = MaterialTheme.colorScheme.onBackground)
        Switch(checked = checked, onCheckedChange = onToggle)
    }
}
