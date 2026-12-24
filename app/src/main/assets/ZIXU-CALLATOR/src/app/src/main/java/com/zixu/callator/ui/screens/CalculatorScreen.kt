package com.zixu.callator.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zixu.callator.core.math.AngleMode
import com.zixu.callator.ui.state.CalculatorViewModel

@Composable
fun CalculatorScreen(vm: CalculatorViewModel, modifier: Modifier = Modifier) {
    val state by vm.uiState.collectAsState()
    val prefs by vm.prefs.collectAsState()
    val haptics = LocalHapticFeedback.current
    var trigMode by remember { mutableStateOf("std") }

    val clickKey: (() -> Unit) -> () -> Unit = { action ->
        {
            if (prefs.hapticsEnabled) {
                haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            }
            action()
        }
    }

    val trigRow = when (trigMode) {
        "inv" -> listOf("asin(" to "asin", "acos(" to "acos", "atan(" to "atan")
        "hyp" -> listOf("sinh(" to "sinh", "cosh(" to "cosh", "tanh(" to "tanh")
        else -> listOf("sin(" to "sin", "cos(" to "cos", "tan(" to "tan")
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        // Display
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .clip(RoundedCornerShape(24.dp))
                .background(MaterialTheme.colorScheme.surface)
                .padding(16.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(AngleMode.DEG, AngleMode.RAD).forEach { mode ->
                        val active = prefs.angleMode == mode
                        Text(
                            text = mode.name,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = if (active) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant)
                                .clickable { vm.setAngleMode(mode) }
                                .padding(horizontal = 12.dp, vertical = 6.dp)
                        )
                    }
                }
                state.memory?.let { mem ->
                    Text(
                        text = "M · $mem",
                        fontSize = 12.sp,
                        fontFamily = FontFamily.Monospace,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }

            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.End
            ) {
                Text(
                    text = state.expression.ifEmpty { "0" },
                    fontSize = 38.sp,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Medium,
                    color = MaterialTheme.colorScheme.onSurface,
                    textAlign = TextAlign.End,
                    maxLines = 1,
                    modifier = Modifier.horizontalScroll(rememberScrollState())
                )
                Text(
                    text = state.error ?: state.preview?.let { "= $it" } ?: "",
                    fontSize = 15.sp,
                    fontFamily = FontFamily.Monospace,
                    color = if (state.error != null) Color(0xFFFB7185) else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp)
                )
            }
        }

        // Memory bar
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            TextButton(onClick = clickKey { vm.memoryClear() }) { Text("MC") }
            TextButton(onClick = clickKey { vm.memoryRecall() }) { Text("MR") }
            TextButton(onClick = clickKey { vm.memoryAdd() }) { Text("M+") }
            TextButton(onClick = clickKey { vm.memorySubtract() }) { Text("M−") }
        }

        // Trig mode + row
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            CalcKey(
                label = when (trigMode) { "std" -> "Trig"; "inv" -> "Inv"; else -> "Hyp" },
                modifier = Modifier.weight(1f),
                isSci = true,
                onClick = clickKey {
                    trigMode = when (trigMode) { "std" -> "inv"; "inv" -> "hyp"; else -> "std" }
                }
            )
            trigRow.forEach { (token, label) ->
                CalcKey(label, Modifier.weight(1f), isSci = true, onClick = clickKey { vm.append(token) })
            }
        }

        // Scientific function rows
        val sciRows = listOf(
            listOf("log(" to "log", "ln(" to "ln", "√(" to "√", "∛(" to "∛", "abs(" to "|x|"),
            listOf("^2" to "x²", "^3" to "x³", "^" to "xʸ", "!" to "n!", "π" to "π"),
            listOf("(" to "(", ")" to ")", "e" to "e", "%" to "%", "÷" to "÷")
        )
        sciRows.forEach { row ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                row.forEach { (token, label) ->
                    CalcKey(
                        label = label,
                        modifier = Modifier.weight(1f),
                        isSci = token != "÷",
                        isOp = token == "÷",
                        onClick = clickKey { vm.append(token, isOperator = token in listOf("^2", "^3", "^", "!", "%", "÷")) }
                    )
                }
            }
        }

        // Numeric rows
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            CalcKey("AC", Modifier.weight(1f), isDestructive = true, onClick = clickKey { vm.clear() })
            CalcKey("DEL", Modifier.weight(1f), isSci = true, onClick = clickKey { vm.deleteLast() })
            CalcKey("×", Modifier.weight(1f), isOp = true, onClick = clickKey { vm.append("×", true) })
            CalcKey("−", Modifier.weight(1f), isOp = true, onClick = clickKey { vm.append("-", true) })
        }

        listOf(
            listOf("7", "8", "9", "+"),
            listOf("4", "5", "6", "1/x"),
            listOf("1", "2", "3", "00")
        ).forEach { row ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                row.forEach { key ->
                    CalcKey(
                        label = key,
                        modifier = Modifier.weight(1f),
                        isOp = key == "+",
                        isSci = key == "1/x",
                        onClick = clickKey {
                            when (key) {
                                "+" -> vm.append("+", true)
                                "1/x" -> vm.append("1÷(")
                                else -> vm.append(key)
                            }
                        }
                    )
                }
            }
        }
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            CalcKey("0", Modifier.weight(2f), onClick = clickKey { vm.append("0") })
            CalcKey(".", Modifier.weight(1f), onClick = clickKey { vm.append(".") })
            CalcKey("=", Modifier.weight(1f), isPrimary = true, onClick = clickKey { vm.evaluate() })
        }
    }
}

@Composable
private fun CalcKey(
    label: String,
    modifier: Modifier = Modifier,
    isPrimary: Boolean = false,
    isOp: Boolean = false,
    isSci: Boolean = false,
    isDestructive: Boolean = false,
    onClick: () -> Unit
) {
    val bg = when {
        isPrimary -> MaterialTheme.colorScheme.primary
        isDestructive -> Color(0xFF281317)
        isOp -> Color(0xFF0D1E33)
        isSci -> Color(0xFF0E1117)
        else -> MaterialTheme.colorScheme.surfaceVariant
    }
    val fg = when {
        isPrimary -> MaterialTheme.colorScheme.onPrimary
        isDestructive -> Color(0xFFFB7185)
        isOp -> Color(0xFF5EB2FF)
        else -> MaterialTheme.colorScheme.onSurface
    }

    Box(
        modifier = modifier
            .height(50.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(bg)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = label,
            fontSize = if (isSci) 13.sp else 18.sp,
            fontFamily = FontFamily.Monospace,
            fontWeight = FontWeight.Medium,
            color = fg
        )
    }
}
