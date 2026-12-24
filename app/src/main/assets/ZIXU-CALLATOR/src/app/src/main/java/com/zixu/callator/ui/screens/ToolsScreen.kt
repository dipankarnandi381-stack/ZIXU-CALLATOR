package com.zixu.callator.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zixu.callator.core.converters.Converters
import com.zixu.callator.core.converters.UnitCategory
import com.zixu.callator.data.CurrencyRepository
import com.zixu.callator.data.ExchangeRatesSnapshot
import kotlinx.coroutines.launch
import java.time.LocalDate

@Composable
fun ToolsScreen(modifier: Modifier = Modifier) {
    val tools = listOf("Units", "Currency", "Percent", "Date", "BMI", "Base")
    var selected by remember { mutableStateOf("Units") }

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Utility Suite", fontSize = 22.sp, fontWeight = FontWeight.SemiBold)

        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            tools.forEach { tool ->
                FilterChip(
                    selected = selected == tool,
                    onClick = { selected = tool },
                    label = { Text(tool) }
                )
            }
        }

        when (selected) {
            "Units" -> UnitToolCard()
            "Currency" -> CurrencyToolCard()
            "Percent" -> PercentToolCard()
            "Date" -> DateToolCard()
            "BMI" -> BmiToolCard()
            "Base" -> BaseToolCard()
        }
    }
}

@Composable
private fun UnitToolCard() {
    var category by remember { mutableStateOf(UnitCategory.LENGTH) }
    var fromId by remember { mutableStateOf("km") }
    var toId by remember { mutableStateOf("m") }
    var input by remember { mutableStateOf("1") }

    val result = input.toDoubleOrNull()?.let { Converters.convertUnit(it, category, fromId, toId) }
    val toUnit = category.units.firstOrNull { it.id == toId }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            UnitCategory.entries.forEach { cat ->
                FilterChip(
                    selected = category == cat,
                    onClick = {
                        category = cat
                        fromId = cat.units.first().id
                        toId = cat.units.getOrElse(1) { cat.units.first() }.id
                    },
                    label = { Text(cat.title) }
                )
            }
        }

        OutlinedTextField(
            value = input,
            onValueChange = { input = it },
            label = { Text("Value ($fromId)") },
            modifier = Modifier.fillMaxWidth()
        )

        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            category.units.forEach { u ->
                FilterChip(
                    selected = fromId == u.id,
                    onClick = { fromId = u.id },
                    label = { Text("From ${u.symbol}") }
                )
            }
        }

        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            category.units.forEach { u ->
                FilterChip(
                    selected = toId == u.id,
                    onClick = { toId = u.id },
                    label = { Text("To ${u.symbol}") }
                )
            }
        }

        OutlinedButton(onClick = {
            val prevFrom = fromId
            fromId = toId
            toId = prevFrom
        }) {
            Text("Swap Units")
        }

        Text(
            text = result?.let { "= ${"%.6f".format(it).trimEnd('0').trimEnd('.')} ${toUnit?.symbol.orEmpty()}" } ?: "—",
            fontFamily = FontFamily.Monospace,
            fontSize = 22.sp,
            color = MaterialTheme.colorScheme.primary
        )
    }
}

@Composable
private fun CurrencyToolCard() {
    val repo = remember { CurrencyRepository() }
    val scope = rememberCoroutineScope()
    val currencies = listOf("USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "AED", "SAR", "PKR")
    var snapshot by remember { mutableStateOf<ExchangeRatesSnapshot?>(null) }
    var status by remember { mutableStateOf("Tap Refresh to load live exchange rates.") }
    var amount by remember { mutableStateOf("100") }
    var fromCode by remember { mutableStateOf("USD") }
    var toCode by remember { mutableStateOf("EUR") }

    val converted = snapshot?.let { s ->
        val num = amount.toDoubleOrNull() ?: return@let null
        val rFrom = s.rates[fromCode] ?: return@let null
        val rTo = s.rates[toCode] ?: return@let null
        (num / rFrom) * rTo
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedTextField(
            value = amount,
            onValueChange = { amount = it },
            label = { Text("Amount ($fromCode)") },
            modifier = Modifier.fillMaxWidth()
        )
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            currencies.forEach { code ->
                FilterChip(selected = fromCode == code, onClick = { fromCode = code }, label = { Text(code) })
            }
        }
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            currencies.forEach { code ->
                FilterChip(selected = toCode == code, onClick = { toCode = code }, label = { Text("→ $code") })
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Button(onClick = {
                status = "Fetching live rates..."
                scope.launch {
                    repo.fetchLatestUsdRates()
                        .onSuccess {
                            snapshot = it
                            status = "Last updated: ${it.lastUpdatedUtc}"
                        }
                        .onFailure {
                            status = "Offline or API unavailable. Basic calculator works offline."
                        }
                }
            }) {
                Text("Refresh Rates")
            }
            OutlinedButton(onClick = {
                val tmp = fromCode
                fromCode = toCode
                toCode = tmp
            }) {
                Text("Swap")
            }
        }
        Text(status, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        converted?.let {
            Text(
                text = "= ${"%.2f".format(it)} $toCode",
                fontFamily = FontFamily.Monospace,
                fontSize = 22.sp,
                color = MaterialTheme.colorScheme.primary
            )
        }
    }
}

@Composable
private fun PercentToolCard() {
    var pct by remember { mutableStateOf("15") }
    var total by remember { mutableStateOf("200") }
    var fromVal by remember { mutableStateOf("100") }
    var toVal by remember { mutableStateOf("125") }

    val r1 = if (pct.toDoubleOrNull() != null && total.toDoubleOrNull() != null) {
        Converters.percentOf(pct.toDouble(), total.toDouble())
    } else null
    val r2 = if (pct.toDoubleOrNull() != null && total.toDoubleOrNull() != null) {
        Converters.whatPercentOf(pct.toDouble(), total.toDouble())
    } else null
    val r3 = if (fromVal.toDoubleOrNull() != null && toVal.toDoubleOrNull() != null) {
        Converters.percentChange(fromVal.toDouble(), toVal.toDouble())
    } else null

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        OutlinedTextField(value = pct, onValueChange = { pct = it }, label = { Text("Value X / Percent (%)") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = total, onValueChange = { total = it }, label = { Text("Total Y") }, modifier = Modifier.fillMaxWidth())
        Text(r1?.let { "$pct% of $total = $it" } ?: "—", fontFamily = FontFamily.Monospace, fontSize = 16.sp, color = MaterialTheme.colorScheme.primary)
        Text(r2?.let { "$pct is ${"%.2f".format(it)}% of $total" } ?: "Cannot divide by zero", fontFamily = FontFamily.Monospace, fontSize = 14.sp)

        OutlinedTextField(value = fromVal, onValueChange = { fromVal = it }, label = { Text("From Value") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = toVal, onValueChange = { toVal = it }, label = { Text("To Value") }, modifier = Modifier.fillMaxWidth())
        Text(
            r3?.let { "Change: ${if (it > 0) "+" else ""}${"%.2f".format(it)}%" } ?: "Invalid base (0)",
            fontFamily = FontFamily.Monospace,
            fontSize = 16.sp,
            color = MaterialTheme.colorScheme.primary
        )
    }
}

@Composable
private fun DateToolCard() {
    var startText by remember { mutableStateOf(LocalDate.now().toString()) }
    var endText by remember { mutableStateOf(LocalDate.now().plusDays(30).toString()) }
    var daysOffset by remember { mutableStateOf("14") }

    val startDate = runCatching { LocalDate.parse(startText.trim()) }.getOrNull()
    val endDate = runCatching { LocalDate.parse(endText.trim()) }.getOrNull()
    val diff = if (startDate != null && endDate != null) Converters.dateDifference(startDate, endDate) else null
    val shifted = if (startDate != null && daysOffset.toLongOrNull() != null) {
        startDate.plusDays(daysOffset.toLong()).toString()
    } else null

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        OutlinedTextField(
            value = startText,
            onValueChange = { startText = it },
            label = { Text("Start Date (YYYY-MM-DD)") },
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = endText,
            onValueChange = { endText = it },
            label = { Text("End Date (YYYY-MM-DD)") },
            modifier = Modifier.fillMaxWidth()
        )
        if (diff != null) {
            Text(
                text = "${diff.totalDays} total days (${diff.years}y ${diff.months}m ${diff.days}d)",
                fontFamily = FontFamily.Monospace,
                fontSize = 16.sp,
                color = MaterialTheme.colorScheme.primary
            )
        } else {
            Text("Enter valid ISO dates (YYYY-MM-DD).", color = MaterialTheme.colorScheme.error, fontSize = 12.sp)
        }

        OutlinedTextField(
            value = daysOffset,
            onValueChange = { daysOffset = it },
            label = { Text("Add/Subtract Days from Start Date") },
            modifier = Modifier.fillMaxWidth()
        )
        shifted?.let {
            Text("Offset Date: $it", fontFamily = FontFamily.Monospace, fontSize = 15.sp)
        }
    }
}

@Composable
private fun BmiToolCard() {
    var weight by remember { mutableStateOf("70") }
    var height by remember { mutableStateOf("175") }
    val res = if (weight.toDoubleOrNull() != null && height.toDoubleOrNull() != null) {
        Converters.calculateBmi(weight.toDouble(), height.toDouble())
    } else null
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        OutlinedTextField(value = weight, onValueChange = { weight = it }, label = { Text("Weight (kg)") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(value = height, onValueChange = { height = it }, label = { Text("Height (cm)") }, modifier = Modifier.fillMaxWidth())
        Text(
            text = res?.let { "BMI ${"%.1f".format(it.bmi)} · ${it.category}" } ?: "—",
            fontFamily = FontFamily.Monospace,
            fontSize = 18.sp,
            color = MaterialTheme.colorScheme.primary
        )
    }
}

@Composable
private fun BaseToolCard() {
    var bin by remember { mutableStateOf("11111111") }
    var oct by remember { mutableStateOf("377") }
    var dec by remember { mutableStateOf("255") }
    var hex by remember { mutableStateOf("FF") }
    var error by remember { mutableStateOf<String?>(null) }

    fun updateFrom(raw: String, radix: Int) {
        val converted = Converters.convertBase(raw, radix)
        if (converted == null) {
            error = "Invalid base-$radix value"
        } else {
            error = null
            bin = converted.bin
            oct = converted.oct
            dec = converted.dec
            hex = converted.hex
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        error?.let {
            Text(it, color = MaterialTheme.colorScheme.error, fontSize = 12.sp)
        }
        OutlinedTextField(
            value = dec,
            onValueChange = { dec = it; updateFrom(it, 10) },
            label = { Text("Decimal (Base 10)") },
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = hex,
            onValueChange = { hex = it.uppercase(); updateFrom(it, 16) },
            label = { Text("Hexadecimal (Base 16)") },
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = bin,
            onValueChange = { bin = it; updateFrom(it, 2) },
            label = { Text("Binary (Base 2)") },
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = oct,
            onValueChange = { oct = it; updateFrom(it, 8) },
            label = { Text("Octal (Base 8)") },
            modifier = Modifier.fillMaxWidth()
        )
    }
}
