package com.zixu.callator

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Bundle
import android.view.HapticFeedbackConstants
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zixu.callator.core.ExpressionEvaluator
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.text.DecimalFormat
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import kotlin.math.pow

private val Bg = Color(0xFF05070B)
private val Panel = Color(0xFF111722)
private val Key = Color(0xFF192330)
private val Blue = Color(0xFF48B8FF)
private val Muted = Color(0xFF8A9AAA)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(5,7,11)
        window.navigationBarColor = android.graphics.Color.rgb(5,7,11)
        setContent { ZixuApp() }
    }
}

@Composable fun ZixuApp() {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val prefs = remember { context.getSharedPreferences("zixu", Context.MODE_PRIVATE) }
    var expression by rememberSaveable { mutableStateOf("") }
    var result by rememberSaveable { mutableStateOf("0") }
    var degrees by rememberSaveable { mutableStateOf(true) }
    var memory by rememberSaveable { mutableDoubleStateOf(0.0) }
    var page by rememberSaveable { mutableStateOf("Calculator") }
    var history by remember { mutableStateOf(prefs.getStringSet("history", emptySet())?.toList()?.reversed() ?: emptyList()) }
    var error by remember { mutableStateOf("") }
    val evaluator = remember(degrees) { ExpressionEvaluator(degrees) }
    fun calculate() {
        try {
            val v = evaluator.evaluate(expression)
            result = DecimalFormat("#,##0.##########").format(v)
            error = ""
        } catch (e: Exception) { error = e.message ?: "Invalid expression" }
    }
    fun press(s: String) {
        when(s) {
            "AC" -> { expression=""; result="0"; error="" }
            "DEL" -> { expression=expression.dropLast(1); error=""; if(expression.isNotBlank()) calculate() else result="0" }
            "=" -> if(expression.isNotBlank()) { calculate(); if(error.isEmpty()) { val line="$expression = $result"; history=(listOf(line)+history).take(100); prefs.edit().putStringSet("history", history.toSet()).apply(); expression=result.replace(",", "") } }
            "MR" -> expression += memory.toString()
            "MC" -> memory=0.0
            "M+" -> { calculate(); if(error.isEmpty()) memory += evaluator.evaluate(expression) }
            "M-" -> { calculate(); if(error.isEmpty()) memory -= evaluator.evaluate(expression) }
            "COPY" -> clipboard.setText(AnnotatedString(result))
            "PASTE" -> { val cm=context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager; expression += cm.primaryClip?.getItemAt(0)?.coerceToText(context)?.toString().orEmpty() }
            "DEG/RAD" -> degrees=!degrees
            else -> { expression += s; error=""; runCatching { calculate() } }
        }
    }
    MaterialTheme(colorScheme = darkColorScheme(primary=Blue, background=Bg, surface=Panel, onBackground=Color.White, onSurface=Color.White)) {
        Column(Modifier.fillMaxSize().background(Bg).padding(horizontal=16.dp)) {
            Row(Modifier.fillMaxWidth().padding(top=18.dp,bottom=12.dp), verticalAlignment=Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) { Text("ZIXU", color=Blue, fontSize=13.sp, fontWeight=FontWeight.Bold, letterSpacing=4.sp); Text("CALLATOR", color=Color.White, fontSize=25.sp, fontWeight=FontWeight.Bold, letterSpacing=1.sp) }
                Text(if(degrees) "DEG" else "RAD", color=Blue, modifier=Modifier.clickable { press("DEG/RAD") }.background(Panel, RoundedCornerShape(14.dp)).padding(horizontal=16.dp, vertical=10.dp))
            }
            NavigationBar(containerColor=Bg, contentColor=Color.White, modifier=Modifier.height(54.dp)) {
                listOf("Calculator","Tools","History").forEach { item -> NavigationBarItem(selected=page==item,onClick={page=item},icon={ when(item){"Calculator"->Icon(Icons.Default.Calculate,null);"Tools"->Icon(Icons.Default.Tune,null);else->Icon(Icons.Default.History,null)} },label={Text(item,fontSize=10.sp)},colors=NavigationBarItemDefaults.colors(selectedIconColor=Blue,selectedTextColor=Blue,indicatorColor=Panel,unselectedIconColor=Muted,unselectedTextColor=Muted)) }
            }
            AnimatedContent(page, label="page") { p ->
                when(p) {
                    "Calculator" -> CalculatorScreen(expression,result,error,degrees,::press, { expression=it; calculate() })
                    "History" -> HistoryScreen(history, onSelect={ expression=it.substringBefore(" = "); page="Calculator"; calculate() }, onClear={history= emptyList();prefs.edit().remove("history").apply()})
                    else -> ToolsScreen()
                }
            }
        }
    }
}

@Composable private fun CalculatorScreen(expression:String,result:String,error:String,degrees:Boolean,onPress:(String)->Unit,onExpression:(String)->Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()), verticalArrangement=Arrangement.Bottom) {
        Spacer(Modifier.weight(1f))
        Text(expression.ifBlank { "0" }, Modifier.fillMaxWidth().padding(top=10.dp,bottom=8.dp), color=Muted, fontSize=24.sp, textAlign=TextAlign.End, maxLines=2)
        Text(result, Modifier.fillMaxWidth(), color=Color.White, fontSize=42.sp, fontWeight=FontWeight.Light, textAlign=TextAlign.End, maxLines=1)
        if(error.isNotBlank()) Text(error, color=Color(0xFFFF6B78), fontSize=12.sp, modifier=Modifier.align(Alignment.End).padding(top=4.dp))
        Row(Modifier.fillMaxWidth().padding(vertical=12.dp), horizontalArrangement=Arrangement.spacedBy(8.dp)) { listOf("MC","MR","M+","M-","COPY","PASTE").forEach { SmallKey(it) { onPress(it) } } }
        val rows = listOf(
            listOf("sin(","cos(","tan(","log(","ln("),
            listOf("asin(","acos(","atan(","sqrt(","cbrt("),
            listOf("sinh(","cosh(","tanh(","abs(","!"),
            listOf("(",")","π","e","%"),
            listOf("AC","DEL","%","÷","×"),
            listOf("7","8","9","-","+"),
            listOf("4","5","6","x²","x³"),
            listOf("1","2","3","^","1/"),
            listOf("0",".","±","abs(","=")
        )
        rows.forEachIndexed { ri,row -> Row(Modifier.fillMaxWidth().padding(bottom=8.dp), horizontalArrangement=Arrangement.spacedBy(8.dp)) {
            row.forEach { label ->
                val wide = label=="0"
                val display = when(label){"sqrt("->"√";"cbrt("->"∛";"x²"->"x²";"x³"->"x³";"1/"->"1/x";"±"->"±";else->label}
                KeyButton(display, Modifier.weight(if(wide) 1.35f else 1f), accent=label in listOf("AC","DEL","%","÷","×","-","+","^","=")) {
                    when(label) {
                        "x²" -> onExpression("(${expression})^2")
                        "x³" -> onExpression("(${expression})^3")
                        "1/" -> onExpression("1/(${expression})")
                        "±" -> onExpression(if(expression.startsWith("-")) expression.drop(1) else "-($expression)")
                        else -> onPress(label)
                    }
                }
            }
        } }
        Spacer(Modifier.height(10.dp))
    }
}

@Composable private fun SmallKey(label:String, action:()->Unit) { Text(label,Modifier.background(Panel,RoundedCornerShape(12.dp)).clickable { action() }.padding(horizontal=10.dp,vertical=10.dp),color=Blue,fontSize=11.sp,fontWeight=FontWeight.SemiBold) }
@Composable private fun KeyButton(label:String,modifier:Modifier=Modifier,accent:Boolean=false,onClick:()->Unit) {
    var pressed by remember { mutableStateOf(false) }; val scale by animateFloatAsState(if(pressed) .94f else 1f,label="keyScale")
    Box(modifier.height(52.dp).scale(scale).background(if(accent) Color(0xFF12334B) else Key,RoundedCornerShape(17.dp)).clickable { pressed=true; onClick(); pressed=false },contentAlignment=Alignment.Center) { Text(label,color=if(accent) Blue else Color(0xFFEAF3FA),fontSize=if(label.length>4) 14.sp else 18.sp,fontWeight=FontWeight.Medium) }
}

@Composable private fun HistoryScreen(history:List<String>,onSelect:(String)->Unit,onClear:()->Unit) {
    Column(Modifier.fillMaxSize().padding(top=18.dp)) {
        Row(verticalAlignment=Alignment.CenterVertically) { Text("Calculation history",fontSize=20.sp,fontWeight=FontWeight.SemiBold,modifier=Modifier.weight(1f)); Text("CLEAR",color=Blue,modifier=Modifier.clickable { onClear() }.padding(8.dp)) }
        if(history.isEmpty()) Box(Modifier.fillMaxSize(),contentAlignment=Alignment.Center) { Text("No calculations yet",color=Muted) }
        LazyColumn { items(history) { line -> Text(line,Modifier.fillMaxWidth().padding(vertical=10.dp).background(Panel,RoundedCornerShape(14.dp)).clickable { onSelect(line) }.padding(16.dp),color=Color.White,fontSize=16.sp) } }
    }
}

@Composable private fun ToolsScreen() {
    var tab by rememberSaveable { mutableStateOf("Percentage") }
    Column(Modifier.fillMaxSize().padding(top=16.dp)) {
        Text("Smart tools",fontSize=22.sp,fontWeight=FontWeight.SemiBold)
        Row(Modifier.fillMaxWidth().padding(vertical=12.dp),horizontalArrangement=Arrangement.spacedBy(6.dp)) { listOf("Percentage","BMI","Base","Date","Units","Currency").forEach { t -> Text(t,Modifier.background(if(tab==t) Color(0xFF12334B) else Panel,RoundedCornerShape(10.dp)).clickable { tab=t }.padding(horizontal=10.dp,vertical=9.dp),color=if(tab==t) Blue else Muted,fontSize=11.sp) } }
        when(tab) {
            "Percentage" -> PercentageTool()
            "BMI" -> BmiTool()
            "Base" -> BaseTool()
            "Date" -> DateTool()
            "Units" -> UnitTool()
            else -> CurrencyTool()
        }
    }
}

@Composable private fun ToolField(label:String,value:String,onChange:(String)->Unit) {
    Column(Modifier.fillMaxWidth().padding(vertical=6.dp)) { Text(label,color=Muted,fontSize=12.sp); OutlinedTextField(value,onChange,modifier=Modifier.fillMaxWidth(),singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=Blue,unfocusedBorderColor=Key,focusedTextColor=Color.White,unfocusedTextColor=Color.White)) }
}
@Composable private fun ToolResult(text:String) { Text(text,Modifier.fillMaxWidth().padding(top=12.dp).background(Panel,RoundedCornerShape(14.dp)).padding(16.dp),color=Blue,fontSize=18.sp,fontWeight=FontWeight.SemiBold) }
@Composable private fun PercentageTool() { var a by remember { mutableStateOf(" ") }; var b by remember { mutableStateOf(" ") }; val x=a.toDoubleOrNull(); val y=b.toDoubleOrNull(); ToolField("Percentage (%)",a){a=it}; ToolField("Of number",b){b=it}; ToolResult(if(x!=null&&y!=null) "${x}% of ${y} = ${x*y/100}" else "Enter percentage and number") }
@Composable private fun BmiTool() { var kg by remember { mutableStateOf("") }; var cm by remember { mutableStateOf("") }; ToolField("Weight (kg)",kg){kg=it}; ToolField("Height (cm)",cm){cm=it}; val bmi=kg.toDoubleOrNull()?.let { w -> cm.toDoubleOrNull()?.takeIf{it>0}?.let{w/(it/100).pow(2)} }; ToolResult(bmi?.let { "BMI: ${"%.1f".format(it)}" } ?: "Enter valid height and weight") }
@Composable private fun BaseTool() { var input by remember { mutableStateOf("1010") }; var base by remember { mutableStateOf("2") }; ToolField("Number",input){input=it}; Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) { listOf("2","8","10","16").forEach { Text(it,Modifier.background(if(base==it) Color(0xFF12334B) else Panel,RoundedCornerShape(10.dp)).clickable { base=it }.padding(12.dp),color=Blue) } }; val n=runCatching{input.trim().toLong(base.toInt())}.getOrNull(); ToolResult(n?.let { "BIN ${it.toString(2)}   OCT ${it.toString(8)}\nDEC $it   HEX ${it.toString(16).uppercase()}" } ?: "Invalid base-${base} number") }
@Composable private fun DateTool() { var start by remember { mutableStateOf("2026-01-01") }; var end by remember { mutableStateOf(LocalDate.now().toString()) }; ToolField("Start date (YYYY-MM-DD)",start){start=it}; ToolField("End date (YYYY-MM-DD)",end){end=it}; val days=runCatching{ChronoUnit.DAYS.between(LocalDate.parse(start),LocalDate.parse(end))}.getOrNull(); ToolResult(days?.let { "Difference: ${kotlin.math.abs(it)} days" } ?: "Use valid YYYY-MM-DD dates") }
@Composable private fun UnitTool() { var km by remember { mutableStateOf("1") }; ToolField("Kilometres",km){km=it}; ToolResult(km.toDoubleOrNull()?.let { "$it km = ${it*1000} m = ${it*0.621371} mi" } ?: "Enter a valid distance") }
@Composable private fun CurrencyTool() {
    var amount by remember { mutableStateOf("1") }; var from by remember { mutableStateOf("USD") }; var to by remember { mutableStateOf("BDT") }; var answer by remember { mutableStateOf("Tap refresh to load live rates") }; var updated by remember { mutableStateOf("") }; var loading by remember { mutableStateOf(false) }; val scope= rememberCoroutineScope()
    ToolField("Amount",amount){amount=it}
    Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) { OutlinedTextField(from,{from=it.uppercase().take(3)},modifier=Modifier.weight(1f),label={Text("From")},singleLine=true); OutlinedTextField(to,{to=it.uppercase().take(3)},modifier=Modifier.weight(1f),label={Text("To")},singleLine=true) }
    Button(onClick={ scope.launch { loading=true; answer=withContext(Dispatchers.IO){ runCatching { val url="https://api.frankfurter.app/latest?from=$from&to=$to"; val req=Request.Builder().url(url).build(); OkHttpClient().newCall(req).execute().use { r -> if(!r.isSuccessful) error("Rate service unavailable"); val json=JSONObject(r.body!!.string()); val rate=json.getJSONObject("rates").getDouble(to); val value=(amount.toDouble()*rate); "${amount} $from = ${"%.4f".format(value)} $to" to json.optString("date") } }.fold({updated=it.second;it.first},{"Could not load rate: ${it.message}"}) }; loading=false } },enabled=!loading,colors=ButtonDefaults.buttonColors(containerColor=Color(0xFF12334B))) { Text(if(loading) "Loading…" else "Refresh live rate") }
    ToolResult(answer); if(updated.isNotBlank()) Text("Rate date: $updated · Frankfurter API",color=Muted,fontSize=11.sp)
}
