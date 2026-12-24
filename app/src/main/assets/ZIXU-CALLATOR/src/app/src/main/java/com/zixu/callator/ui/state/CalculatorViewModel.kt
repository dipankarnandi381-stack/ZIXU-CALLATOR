package com.zixu.callator.ui.state

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.zixu.callator.core.math.AngleMode
import com.zixu.callator.core.math.EvalResult
import com.zixu.callator.core.math.MathExpressionEngine
import com.zixu.callator.data.PreferencesRepository
import com.zixu.callator.data.UserPrefs
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class HistoryEntry(
    val id: Long,
    val expression: String,
    val formattedResult: String,
    val rawResult: String,
    val angleMode: AngleMode
)

data class CalculatorUiState(
    val expression: String = "",
    val preview: String? = null,
    val error: String? = null,
    val memory: Double? = null,
    val history: List<HistoryEntry> = emptyList(),
    val justEvaluated: Boolean = false
)

class CalculatorViewModel(application: Application) : AndroidViewModel(application) {
    private val prefsRepo = PreferencesRepository(application)

    val prefs: StateFlow<UserPrefs> = prefsRepo.prefsFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = UserPrefs()
    )

    private val _uiState = MutableStateFlow(CalculatorUiState())
    val uiState: StateFlow<CalculatorUiState> = _uiState.asStateFlow()

    fun append(token: String, isOperator: Boolean = false) {
        val current = _uiState.value
        val nextExpr = if (current.justEvaluated && !isOperator) token else current.expression + token
        updateExpression(nextExpr)
    }

    fun clear() {
        _uiState.value = _uiState.value.copy(expression = "", preview = null, error = null, justEvaluated = false)
    }

    fun deleteLast() {
        val expr = _uiState.value.expression
        if (expr.isEmpty()) return
        val next = expr.dropLast(1)
        updateExpression(next)
    }

    fun evaluate() {
        val current = _uiState.value
        if (current.expression.isBlank()) return
        val p = prefs.value
        when (val res = MathExpressionEngine.evaluate(current.expression, p.angleMode, autoCloseParens = true)) {
            is EvalResult.Success -> {
                val formatted = MathExpressionEngine.format(
                    res.value,
                    precision = p.precision,
                    thousandsSeparator = p.thousandsSeparator,
                    scientificNotation = p.scientificNotation
                )
                val raw = res.value.toString().removeSuffix(".0")
                val entry = HistoryEntry(
                    id = System.currentTimeMillis(),
                    expression = current.expression,
                    formattedResult = formatted,
                    rawResult = raw,
                    angleMode = p.angleMode
                )
                _uiState.value = current.copy(
                    expression = raw,
                    preview = null,
                    error = null,
                    justEvaluated = true,
                    history = (listOf(entry) + current.history).take(100)
                )
            }
            is EvalResult.Error -> {
                _uiState.value = current.copy(error = res.message, preview = null)
            }
        }
    }

    fun memoryClear() {
        _uiState.value = _uiState.value.copy(memory = null)
    }

    fun memoryRecall() {
        val mem = _uiState.value.memory ?: return
        append(mem.toString().removeSuffix(".0"))
    }

    fun memoryAdd() {
        val res = MathExpressionEngine.evaluate(_uiState.value.expression.ifBlank { "0" }, prefs.value.angleMode, true)
        if (res is EvalResult.Success) {
            _uiState.value = _uiState.value.copy(memory = (_uiState.value.memory ?: 0.0) + res.value)
        }
    }

    fun memorySubtract() {
        val res = MathExpressionEngine.evaluate(_uiState.value.expression.ifBlank { "0" }, prefs.value.angleMode, true)
        if (res is EvalResult.Success) {
            _uiState.value = _uiState.value.copy(memory = (_uiState.value.memory ?: 0.0) - res.value)
        }
    }

    fun clearHistory() {
        _uiState.value = _uiState.value.copy(history = emptyList())
    }

    fun toggleTheme() = viewModelScope.launch { prefsRepo.setDarkTheme(!prefs.value.darkTheme) }
    fun setAngleMode(mode: AngleMode) = viewModelScope.launch { prefsRepo.setAngleMode(mode) }
    fun setPrecision(p: Int) = viewModelScope.launch { prefsRepo.setPrecision(p) }
    fun setThousandsSeparator(enabled: Boolean) = viewModelScope.launch { prefsRepo.setThousandsSeparator(enabled) }
    fun setHaptics(enabled: Boolean) = viewModelScope.launch { prefsRepo.setHapticsEnabled(enabled) }

    private fun updateExpression(expr: String) {
        val p = prefs.value
        val preview = if (expr.isBlank()) null else {
            when (val r = MathExpressionEngine.evaluate(expr, p.angleMode, autoCloseParens = true)) {
                is EvalResult.Success -> MathExpressionEngine.format(r.value, p.precision, p.thousandsSeparator, p.scientificNotation)
                is EvalResult.Error -> null
            }
        }
        _uiState.value = _uiState.value.copy(
            expression = expr,
            preview = preview,
            error = null,
            justEvaluated = false
        )
    }
}
