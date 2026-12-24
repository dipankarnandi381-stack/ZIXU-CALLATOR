package com.zixu.callator

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Calculate
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import com.zixu.callator.ui.screens.CalculatorScreen
import com.zixu.callator.ui.screens.SettingsScreen
import com.zixu.callator.ui.screens.SplashScreen
import com.zixu.callator.ui.screens.ToolsScreen
import com.zixu.callator.ui.state.CalculatorViewModel
import com.zixu.callator.ui.theme.ZixuCallatorTheme

private enum class AppDestination(val label: String) {
    CALCULATOR("Calculator"),
    TOOLS("Tools"),
    SETTINGS("Settings")
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            ZixuRoot()
        }
    }
}

@Composable
private fun ZixuRoot(vm: CalculatorViewModel = viewModel()) {
    val prefs by vm.prefs.collectAsState()
    var showSplash by remember { mutableStateOf(true) }
    var destination by remember { mutableStateOf(AppDestination.CALCULATOR) }

    ZixuCallatorTheme(darkTheme = prefs.darkTheme) {
        if (showSplash) {
            SplashScreen(onFinished = { showSplash = false })
        } else {
            Scaffold(
                bottomBar = {
                    NavigationBar {
                        NavigationBarItem(
                            selected = destination == AppDestination.CALCULATOR,
                            onClick = { destination = AppDestination.CALCULATOR },
                            icon = { Icon(Icons.Outlined.Calculate, contentDescription = null) },
                            label = { Text("Calculator") }
                        )
                        NavigationBarItem(
                            selected = destination == AppDestination.TOOLS,
                            onClick = { destination = AppDestination.TOOLS },
                            icon = { Icon(Icons.Outlined.Tune, contentDescription = null) },
                            label = { Text("Tools") }
                        )
                        NavigationBarItem(
                            selected = destination == AppDestination.SETTINGS,
                            onClick = { destination = AppDestination.SETTINGS },
                            icon = { Icon(Icons.Outlined.Settings, contentDescription = null) },
                            label = { Text("Settings") }
                        )
                    }
                }
            ) { padding ->
                when (destination) {
                    AppDestination.CALCULATOR -> CalculatorScreen(vm, Modifier.padding(padding))
                    AppDestination.TOOLS -> ToolsScreen(Modifier.padding(padding))
                    AppDestination.SETTINGS -> SettingsScreen(vm, Modifier.padding(padding))
                }
            }
        }
    }
}
