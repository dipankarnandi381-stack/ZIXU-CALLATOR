package com.zixu.callator

import com.zixu.callator.core.math.AngleMode
import com.zixu.callator.core.math.EvalResult
import com.zixu.callator.core.math.MathExpressionEngine
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MathExpressionEngineTest {
    @Test
    fun basicPrecedence() {
        val res = MathExpressionEngine.evaluate("2+3×4")
        assertTrue(res is EvalResult.Success)
        assertEquals(14.0, (res as EvalResult.Success).value, 1e-9)
    }

    @Test
    fun trigDegreesAndRadians() {
        val deg = MathExpressionEngine.evaluate("sin(30)", AngleMode.DEG) as EvalResult.Success
        assertEquals(0.5, deg.value, 1e-9)

        val rad = MathExpressionEngine.evaluate("sin(π÷2)", AngleMode.RAD) as EvalResult.Success
        assertEquals(1.0, rad.value, 1e-9)
    }

    @Test
    fun factorialAndRoots() {
        val f = MathExpressionEngine.evaluate("5!") as EvalResult.Success
        assertEquals(120.0, f.value, 1e-9)

        val r = MathExpressionEngine.evaluate("√(144)+∛(27)") as EvalResult.Success
        assertEquals(15.0, r.value, 1e-9)
    }

    @Test
    fun invalidDivisionByZero() {
        assertTrue(MathExpressionEngine.evaluate("10÷0") is EvalResult.Error)
    }
}
