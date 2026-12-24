package com.zixu.callator.core.math

import java.math.BigDecimal
import java.math.RoundingMode
import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.util.Locale
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.atan
import kotlin.math.cbrt
import kotlin.math.cos
import kotlin.math.cosh
import kotlin.math.ln
import kotlin.math.log10
import kotlin.math.pow
import kotlin.math.roundToLong
import kotlin.math.sin
import kotlin.math.sinh
import kotlin.math.sqrt
import kotlin.math.tan
import kotlin.math.tanh

enum class AngleMode { DEG, RAD }

sealed class EvalResult {
    data class Success(val value: Double) : EvalResult()
    data class Error(val message: String) : EvalResult()
}

private sealed class Token {
    data class NumberToken(val value: Double) : Token()
    data class IdentToken(val name: String) : Token()
    data class OpToken(val value: Char) : Token()
    data object LParen : Token()
    data object RParen : Token()
    data class PostfixToken(val value: Char) : Token()
    data object AbsBar : Token()
}

/**
 * Safe recursive-descent mathematical expression evaluator.
 * Never executes eval() or dynamic code scripts.
 */
object MathExpressionEngine {

    private val functions = setOf(
        "sin", "cos", "tan",
        "asin", "acos", "atan",
        "sinh", "cosh", "tanh",
        "log", "ln", "sqrt", "cbrt", "abs"
    )

    private val constants = mapOf(
        "pi" to Math.PI,
        "e" to Math.E
    )

    fun evaluate(
        rawExpression: String,
        angleMode: AngleMode = AngleMode.DEG,
        autoCloseParens: Boolean = false
    ): EvalResult {
        val trimmed = rawExpression.trim()
        if (trimmed.isEmpty()) return EvalResult.Error("Empty expression")

        val prepared = if (autoCloseParens) balanceParentheses(trimmed) else trimmed
        val normalized = prepared
            .replace(Regex("\\s+"), "")
            .replace('×', '*')
            .replace('÷', '/')
            .replace('−', '-')
            .replace('–', '-')
            .replace("π", "pi")
            .replace("√", "sqrt")
            .replace("∛", "cbrt")

        val tokens = try {
            tokenize(normalized)
        } catch (ex: IllegalArgumentException) {
            return EvalResult.Error(ex.message ?: "Invalid expression")
        }

        return try {
            val parser = Parser(tokens, angleMode)
            val result = parser.parse()
            if (result.isNaN()) EvalResult.Error("Math error")
            else if (result.isInfinite()) EvalResult.Error("Result out of range")
            else {
                val cleaned = BigDecimal.valueOf(result)
                    .setScale(12, RoundingMode.HALF_UP)
                    .stripTrailingZeros()
                    .toDouble()
                EvalResult.Success(if (cleaned == 0.0) 0.0 else cleaned)
            }
        } catch (ex: IllegalArgumentException) {
            EvalResult.Error(ex.message ?: "Invalid expression")
        } catch (ex: ArithmeticException) {
            EvalResult.Error(ex.message ?: "Arithmetic error")
        }
    }

    fun balanceParentheses(expr: String): String {
        var depth = 0
        for (ch in expr) {
            if (ch == '(') depth++
            else if (ch == ')' && depth > 0) depth--
        }
        return if (depth > 0) expr + ")".repeat(depth) else expr
    }

    fun format(
        value: Double,
        precision: Int = 10,
        thousandsSeparator: Boolean = true,
        scientificNotation: Boolean = true
    ): String {
        if (!value.isFinite()) return "Error"
        if (value == 0.0) return "0"

        val absVal = abs(value)
        if (scientificNotation && (absVal >= 1e12 || absVal < 1e-7)) {
            val fmt = DecimalFormat("0.${"#".repeat(precision.coerceIn(2, 8))}E0", DecimalFormatSymbols(Locale.US))
            return fmt.format(value)
        }

        val pattern = buildString {
            append(if (thousandsSeparator) "#,##0" else "0")
            append('.')
            append("#".repeat(precision.coerceIn(2, 12)))
        }
        val df = DecimalFormat(pattern, DecimalFormatSymbols(Locale.US))
        return df.format(value)
    }

    private fun tokenize(s: String): List<Token> {
        val tokens = mutableListOf<Token>()
        var i = 0
        while (i < s.length) {
            val ch = s[i]
            when {
                ch.isDigit() || ch == '.' -> {
                    val sb = StringBuilder()
                    var dotSeen = false
                    while (i < s.length && (s[i].isDigit() || s[i] == '.')) {
                        if (s[i] == '.') {
                            require(!dotSeen) { "Invalid number format" }
                            dotSeen = true
                        }
                        sb.append(s[i++])
                    }
                    require(sb.toString() != ".") { "Invalid decimal point" }
                    if (i < s.length && (s[i] == 'e' || s[i] == 'E')) {
                        val n1 = s.getOrNull(i + 1)
                        val n2 = s.getOrNull(i + 2)
                        val hasSigned = (n1 == '+' || n1 == '-') && n2 != null && n2.isDigit()
                        val hasDigits = n1 != null && n1.isDigit()
                        if (hasSigned || hasDigits) {
                            sb.append(s[i++])
                            if (s[i] == '+' || s[i] == '-') sb.append(s[i++])
                            while (i < s.length && s[i].isDigit()) sb.append(s[i++])
                        }
                    }
                    tokens.add(Token.NumberToken(sb.toString().toDouble()))
                }

                ch.isLetter() -> {
                    val sb = StringBuilder()
                    while (i < s.length && s[i].isLetter()) {
                        sb.append(s[i++].lowercaseChar())
                    }
                    val name = sb.toString()
                    if (name in functions || name in constants) {
                        tokens.add(Token.IdentToken(name))
                    } else {
                        val candidates = (functions + constants.keys).sortedByDescending { it.length }
                        var pos = 0
                        while (pos < name.length) {
                            val match = candidates.firstOrNull { name.startsWith(it, pos) }
                                ?: throw IllegalArgumentException("Unknown symbol \"$name\"")
                            tokens.add(Token.IdentToken(match))
                            pos += match.length
                        }
                    }
                }

                ch in charArrayOf('+', '-', '*', '/', '^') -> {
                    tokens.add(Token.OpToken(ch))
                    i++
                }

                ch == '(' -> {
                    tokens.add(Token.LParen); i++
                }

                ch == ')' -> {
                    tokens.add(Token.RParen); i++
                }

                ch == '!' || ch == '%' -> {
                    tokens.add(Token.PostfixToken(ch)); i++
                }

                ch == '|' -> {
                    tokens.add(Token.AbsBar); i++
                }

                else -> throw IllegalArgumentException("Unexpected character \"$ch\"")
            }
        }

        // Insert implicit multiplication (e.g., 2π, 2(3+4), 3sin(30))
        val expanded = mutableListOf<Token>()
        for (curr in tokens) {
            val prev = expanded.lastOrNull()
            if (prev != null) {
                val prevEndsValue = prev is Token.NumberToken ||
                    prev is Token.RParen ||
                    prev is Token.PostfixToken ||
                    (prev is Token.IdentToken && prev.name in constants)
                val currStartsValue = curr is Token.NumberToken ||
                    curr is Token.LParen ||
                    curr is Token.IdentToken
                if (prevEndsValue && currStartsValue) {
                    expanded.add(Token.OpToken('*'))
                }
            }
            expanded.add(curr)
        }
        return expanded
    }

    private class Parser(
        private val tokens: List<Token>,
        private val angleMode: AngleMode
    ) {
        private var pos = 0

        private fun peek(): Token? = tokens.getOrNull(pos)
        private fun consume(): Token = tokens[pos++]

        fun parse(): Double {
            val value = parseExpr()
            require(pos >= tokens.size) { "Unexpected trailing token" }
            return value
        }

        private fun parseExpr(): Double {
            var left = parseTerm()
            while (peek() is Token.OpToken && ((peek() as Token.OpToken).value == '+' || (peek() as Token.OpToken).value == '-')) {
                val op = (consume() as Token.OpToken).value
                val right = parseTerm()
                left = if (op == '+') left + right else left - right
            }
            return left
        }

        private fun parseTerm(): Double {
            var left = parseUnary()
            while (peek() is Token.OpToken && ((peek() as Token.OpToken).value == '*' || (peek() as Token.OpToken).value == '/')) {
                val op = (consume() as Token.OpToken).value
                val right = parseUnary()
                if (op == '/') {
                    if (right == 0.0) throw ArithmeticException("Cannot divide by zero")
                    left /= right
                } else {
                    left *= right
                }
            }
            return left
        }

        private fun parseUnary(): Double {
            val t = peek()
            if (t is Token.OpToken && (t.value == '+' || t.value == '-')) {
                consume()
                val v = parseUnary()
                return if (t.value == '-') -v else v
            }
            return parsePower()
        }

        private fun parsePower(): Double {
            val base = parsePostfix()
            val t = peek()
            if (t is Token.OpToken && t.value == '^') {
                consume()
                val exp = parseUnary()
                val res = base.pow(exp)
                require(res.isFinite()) { "Math error" }
                return res
            }
            return base
        }

        private fun parsePostfix(): Double {
            var value = parsePrimary()
            while (peek() is Token.PostfixToken) {
                val p = (consume() as Token.PostfixToken).value
                value = if (p == '!') factorial(value) else value / 100.0
            }
            return value
        }

        private fun parsePrimary(): Double {
            val t = peek() ?: throw IllegalArgumentException("Incomplete expression")
            return when (t) {
                is Token.NumberToken -> {
                    consume(); t.value
                }

                is Token.IdentToken -> {
                    consume()
                    constants[t.name]?.let { return it }
                    val arg = if (peek() is Token.LParen) {
                        consume()
                        val inside = parseExpr()
                        require(peek() is Token.RParen) { "Missing closing parenthesis" }
                        consume()
                        inside
                    } else {
                        parseUnary()
                    }
                    applyFunction(t.name, arg)
                }

                is Token.LParen -> {
                    consume()
                    val v = parseExpr()
                    require(peek() is Token.RParen) { "Missing closing parenthesis" }
                    consume()
                    v
                }

                is Token.AbsBar -> {
                    consume()
                    val v = parseExpr()
                    require(peek() is Token.AbsBar) { "Missing closing vertical bar" }
                    consume()
                    abs(v)
                }

                else -> throw IllegalArgumentException("Invalid expression syntax")
            }
        }

        private fun applyFunction(name: String, arg: Double): Double {
            val toRad = { x: Double -> if (angleMode == AngleMode.DEG) Math.toRadians(x) else x }
            val fromRad = { x: Double -> if (angleMode == AngleMode.DEG) Math.toDegrees(x) else x }
            val clean = { x: Double -> if (abs(x) < 1e-12) 0.0 else x }

            return when (name) {
                "sin" -> clean(sin(toRad(arg)))
                "cos" -> clean(cos(toRad(arg)))
                "tan" -> {
                    val rad = toRad(arg)
                    require(abs(cos(rad)) >= 1e-12) { "Undefined (tangent asymptote)" }
                    clean(tan(rad))
                }
                "asin" -> {
                    require(arg in -1.0..1.0) { "Domain error: asin input must be -1 to 1" }
                    clean(fromRad(asin(arg)))
                }
                "acos" -> {
                    require(arg in -1.0..1.0) { "Domain error: acos input must be -1 to 1" }
                    clean(fromRad(acos(arg)))
                }
                "atan" -> clean(fromRad(atan(arg)))
                "sinh" -> clean(sinh(arg))
                "cosh" -> clean(cosh(arg))
                "tanh" -> clean(tanh(arg))
                "log" -> {
                    require(arg > 0.0) { "Domain error: log input must be > 0" }
                    log10(arg)
                }
                "ln" -> {
                    require(arg > 0.0) { "Domain error: ln input must be > 0" }
                    ln(arg)
                }
                "sqrt" -> {
                    require(arg >= 0.0) { "Domain error: negative square root" }
                    sqrt(arg)
                }
                "cbrt" -> cbrt(arg)
                "abs" -> abs(arg)
                else -> throw IllegalArgumentException("Unknown function \"$name\"")
            }
        }

        private fun factorial(n: Double): Double {
            require(n >= 0.0 && n.isFinite()) { "Factorial requires a non-negative integer" }
            val rounded = n.roundToLong()
            require(abs(n - rounded) < 1e-12) { "Factorial requires an integer" }
            require(rounded <= 170L) { "Result too large" }
            var acc = 1.0
            for (i in 2L..rounded) acc *= i.toDouble()
            return acc
        }
    }
}
