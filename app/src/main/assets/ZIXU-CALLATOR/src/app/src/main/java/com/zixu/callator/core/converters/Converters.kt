package com.zixu.callator.core.converters

import java.math.BigInteger
import java.time.LocalDate
import java.time.Period
import java.time.temporal.ChronoUnit

data class UnitItem(val id: String, val label: String, val symbol: String, val toBase: Double)

enum class UnitCategory(val title: String, val units: List<UnitItem>) {
    LENGTH(
        "Length",
        listOf(
            UnitItem("m", "Meter", "m", 1.0),
            UnitItem("km", "Kilometer", "km", 1000.0),
            UnitItem("cm", "Centimeter", "cm", 0.01),
            UnitItem("mm", "Millimeter", "mm", 0.001),
            UnitItem("mi", "Mile", "mi", 1609.344),
            UnitItem("ft", "Foot", "ft", 0.3048),
            UnitItem("in", "Inch", "in", 0.0254)
        )
    ),
    MASS(
        "Mass",
        listOf(
            UnitItem("kg", "Kilogram", "kg", 1.0),
            UnitItem("g", "Gram", "g", 0.001),
            UnitItem("mg", "Milligram", "mg", 1e-6),
            UnitItem("lb", "Pound", "lb", 0.45359237),
            UnitItem("oz", "Ounce", "oz", 0.028349523125)
        )
    ),
    TEMPERATURE(
        "Temperature",
        listOf(
            UnitItem("c", "Celsius", "°C", 1.0),
            UnitItem("f", "Fahrenheit", "°F", 1.0),
            UnitItem("k", "Kelvin", "K", 1.0)
        )
    ),
    DATA(
        "Data",
        listOf(
            UnitItem("b", "Byte", "B", 1.0),
            UnitItem("kb", "Kilobyte", "KB", 1024.0),
            UnitItem("mb", "Megabyte", "MB", 1024.0 * 1024.0),
            UnitItem("gb", "Gigabyte", "GB", 1024.0 * 1024.0 * 1024.0)
        )
    )
}

object Converters {
    fun convertUnit(value: Double, category: UnitCategory, fromId: String, toId: String): Double {
        if (fromId == toId) return value
        if (category == UnitCategory.TEMPERATURE) {
            val c = when (fromId) {
                "f" -> (value - 32.0) * 5.0 / 9.0
                "k" -> value - 273.15
                else -> value
            }
            return when (toId) {
                "f" -> c * 9.0 / 5.0 + 32.0
                "k" -> c + 273.15
                else -> c
            }
        }
        val from = category.units.first { it.id == fromId }
        val to = category.units.first { it.id == toId }
        return (value * from.toBase) / to.toBase
    }

    fun percentOf(percent: Double, total: Double): Double = (percent / 100.0) * total

    fun whatPercentOf(part: Double, total: Double): Double? =
        if (total == 0.0) null else (part / total) * 100.0

    fun percentChange(from: Double, to: Double): Double? =
        if (from == 0.0) null else ((to - from) / kotlin.math.abs(from)) * 100.0

    data class DateDiff(val totalDays: Long, val years: Int, val months: Int, val days: Int)

    fun dateDifference(start: LocalDate, end: LocalDate): DateDiff {
        val (a, b) = if (start.isAfter(end)) end to start else start to end
        val period = Period.between(a, b)
        val totalDays = ChronoUnit.DAYS.between(a, b)
        return DateDiff(totalDays, period.years, period.months, period.days)
    }

    data class BmiResult(val bmi: Double, val category: String)

    fun calculateBmi(weightKg: Double, heightCm: Double): BmiResult? {
        if (weightKg <= 0 || heightCm <= 0) return null
        val m = heightCm / 100.0
        val bmi = weightKg / (m * m)
        val category = when {
            bmi < 18.5 -> "Underweight"
            bmi < 25.0 -> "Normal weight"
            bmi < 30.0 -> "Overweight"
            else -> "Obese"
        }
        return BmiResult(bmi, category)
    }

    data class BaseResult(val bin: String, val oct: String, val dec: String, val hex: String)

    fun convertBase(raw: String, radix: Int): BaseResult? {
        val cleaned = raw.trim()
        if (cleaned.isEmpty()) return BaseResult("", "", "", "")
        return try {
            val value = BigInteger(cleaned, radix)
            BaseResult(
                bin = value.toString(2),
                oct = value.toString(8),
                dec = value.toString(10),
                hex = value.toString(16).uppercase()
            )
        } catch (_: NumberFormatException) {
            null
        }
    }
}
