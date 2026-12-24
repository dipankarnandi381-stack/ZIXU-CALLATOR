package com.zixu.callator.core

import kotlin.math.*

/** Safe recursive-descent parser. It never evaluates Kotlin/Java source or uses eval. */
class ExpressionEvaluator(var degrees: Boolean = true) {
    private lateinit var tokens: List<String>
    private var pos = 0

    fun evaluate(source: String): Double {
        val normalized = source.replace("×", "*").replace("÷", "/").replace("−", "-")
            .replace("π", "pi").replace("√", "sqrt")
        tokens = Regex("(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?|[A-Za-z]+|[+*/^%(),!\\-]")
            .findAll(normalized).map { it.value }.toList()
        val joined = tokens.joinToString("")
        val compact = normalized.filterNot { it.isWhitespace() }
        require(joined == compact) { "Invalid expression" }
        pos = 0
        val result = expression()
        require(pos == tokens.size) { "Unexpected token" }
        require(result.isFinite()) { "Result is not finite" }
        return result
    }

    private fun peek() = tokens.getOrNull(pos)
    private fun take() = tokens.getOrNull(pos++) ?: error("Unexpected end")
    private fun eat(s: String): Boolean = if (peek() == s) { pos++; true } else false

    private fun expression(): Double {
        var v = term()
        while (true) v = when { eat("+") -> v + term(); eat("-") -> v - term(); else -> return v }
    }
    private fun term(): Double {
        var v = power()
        while (true) v = when { eat("*") -> v * power(); eat("/") -> v / power(); else -> return v }
    }
    private fun power(): Double {
        var v = unary()
        if (eat("^")) v = v.pow(power())
        return v
    }
    private fun unary(): Double = when {
        eat("+") -> unary()
        eat("-") -> -unary()
        else -> postfix()
    }
    private fun postfix(): Double {
        var v = primary()
        while (true) {
            when {
                eat("!") -> { require(v >= 0 && v <= 170 && v % 1.0 == 0.0) { "Factorial needs an integer from 0 to 170" }; var n=1.0; for (i in 2..v.toInt()) n *= i; v=n }
                eat("%") -> v /= 100.0
                else -> return v
            }
        }
    }
    private fun primary(): Double {
        val t = take()
        t.toDoubleOrNull()?.let { return it }
        if (t == "(") { val v = expression(); require(eat(")")) { "Missing )" }; return v }
        if (t == "pi") return Math.PI
        if (t == "e") return Math.E
        val name = t.lowercase()
        require(name in setOf("sin","cos","tan","asin","acos","atan","sinh","cosh","tanh","log","ln","sqrt","cbrt","abs")) { "Unknown function: $t" }
        require(eat("(")) { "Expected ( after $t" }
        val x = expression()
        require(eat(")")) { "Missing )" }
        val a = if (degrees && name in setOf("sin","cos","tan")) Math.toRadians(x) else x
        return when(name) {
            "sin" -> sin(a); "cos" -> cos(a); "tan" -> tan(a)
            "asin" -> angle(asin(x)); "acos" -> angle(acos(x)); "atan" -> angle(atan(x))
            "sinh" -> sinh(x); "cosh" -> cosh(x); "tanh" -> tanh(x)
            "log" -> log10(x); "ln" -> ln(x); "sqrt" -> sqrt(x); "cbrt" -> cbrt(x); "abs" -> abs(x)
            else -> error("Unsupported function")
        }
    }
    private fun angle(r: Double) = if (degrees) Math.toDegrees(r) else r
}
