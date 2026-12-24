package com.zixu.callator.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class ExchangeRatesSnapshot(
    val baseCode: String,
    val rates: Map<String, Double>,
    val lastUpdatedUtc: String
)

/**
 * Fetches live currency exchange rates from open.er-api.com (no API key required).
 * Failures are returned cleanly via Result so offline calculator usage is never disrupted.
 */
class CurrencyRepository {
    suspend fun fetchLatestUsdRates(): Result<ExchangeRatesSnapshot> = withContext(Dispatchers.IO) {
        runCatching {
            val conn = (URL("https://open.er-api.com/v6/latest/USD").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 8000
                readTimeout = 8000
            }
            val code = conn.responseCode
            require(code in 200..299) { "HTTP $code from exchange-rate API" }

            val body = conn.inputStream.bufferedReader().use { it.readText() }
            val json = JSONObject(body)
            require(json.optString("result") == "success") { "Exchange API returned error status" }

            val ratesJson = json.getJSONObject("rates")
            val rates = mutableMapOf<String, Double>()
            val keys = ratesJson.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                rates[k] = ratesJson.getDouble(k)
            }

            ExchangeRatesSnapshot(
                baseCode = json.optString("base_code", "USD"),
                rates = rates,
                lastUpdatedUtc = json.optString("time_last_update_utc", "")
            )
        }
    }
}
