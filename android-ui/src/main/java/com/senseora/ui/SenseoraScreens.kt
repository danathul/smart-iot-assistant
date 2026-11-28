package com.senseora.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp

private val Mist = Color(0xFFF2F5F3)
private val SurfaceTint = Color(0xFFE8EFEC)
private val Border = Color(0xFFDCE5E1)
private val Ink = Color(0xFF26363A)
private val Muted = Color(0xFF526560)
private val Teal = Color(0xFF2F7A73)
private val Safe = Color(0xFF31644A)
private val SafeBackground = Color(0xFFDDF0E3)
private val Warning = Color(0xFF835515)
private val WarningBackground = Color(0xFFFAF0DC)
private val Danger = Color(0xFF9D3F34)
private val DangerBackground = Color(0xFFFBE9E4)

private val SenseoraColors = lightColorScheme(
    primary = Teal, onPrimary = Color.White, background = Mist, onBackground = Ink,
    surface = Color.White, onSurface = Ink, onSurfaceVariant = Muted, outlineVariant = Border,
)

@Composable
fun SenseoraTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = SenseoraColors, content = content)
}

@Composable
fun SenseoraSplashScreen(onOpenDashboard: () -> Unit, modifier: Modifier = Modifier) {
    Box(
        modifier.fillMaxSize().background(Mist).safeDrawingPadding().padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Surface(color = Teal, shape = RoundedCornerShape(18.dp)) {
                Text("S", Modifier.padding(horizontal = 20.dp, vertical = 12.dp),
                    color = Color.White, style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(20.dp))
            Text("SENSEORA", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold, color = Ink)
            Text("Intelligence That Watches Over", color = Muted)
            Spacer(Modifier.height(28.dp))
            Button(onClick = onOpenDashboard) { Text("Open dashboard") }
        }
    }
}

@Composable
private fun StatusPill(label: String, color: Color, background: Color) {
    Surface(color = background, contentColor = color, shape = RoundedCornerShape(24.dp)) {
        Text(label, Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
fun SenseoraSensorCard(reading: SensorReading, modifier: Modifier = Modifier) {
    val label = when (reading.kind) {
        SensorKind.Temperature -> "Temperature"
        SensorKind.Humidity -> "Humidity"
        SensorKind.Gas -> "Gas level"
        SensorKind.Energy -> "Energy"
    }
    OutlinedCard(modifier, colors = CardDefaults.outlinedCardColors(containerColor = Color.White)) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Text(label, color = Muted, style = MaterialTheme.typography.labelLarge)
            Text("${reading.value} ${reading.kind.unit}", color = Ink, style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold)
            StatusPill(
                if (reading.isElevated) "Elevated" else "Normal",
                if (reading.isElevated) Warning else Safe,
                if (reading.isElevated) WarningBackground else SafeBackground,
            )
        }
    }
}

@Composable
fun SenseoraDashboardScreen(
    state: DashboardUiState,
    onOpenAlerts: () -> Unit,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val elevated = state.readings.count { it.isElevated }
    LazyColumn(
        modifier.fillMaxSize().background(Mist).safeDrawingPadding(),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Text("SENSEORA", color = Teal, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            Text("Home overview", color = Ink, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        }
        item {
            Surface(
                color = when {
                    state.error != null || elevated > 0 -> DangerBackground
                    state.isLoading || state.readings.isEmpty() -> SurfaceTint
                    else -> SafeBackground
                },
                shape = RoundedCornerShape(20.dp),
            ) {
                Column(Modifier.fillMaxWidth().padding(16.dp)) {
                    Text("HOME STATUS", style = MaterialTheme.typography.labelMedium, color = Muted)
                    Text(when {
                        state.error != null -> "Connection interrupted"
                        state.isLoading -> "Checking sensors"
                        state.readings.isEmpty() -> "Waiting for readings"
                        elevated > 0 -> "Attention needed"
                        else -> "Everything is safe"
                    }, style = MaterialTheme.typography.titleLarge, color = Ink, fontWeight = FontWeight.Bold)
                    Text(when {
                        state.error != null -> state.error
                        elevated > 0 -> "$elevated sensor readings above threshold"
                        state.isDemo -> "Simulated sensor readings"
                        else -> "Live sensor overview"
                    }, color = Muted)
                    if (state.error != null) TextButton(onClick = onRetry) { Text("Retry") }
                    if (elevated > 0) TextButton(onClick = onOpenAlerts) { Text("View alerts") }
                }
            }
        }
        if (state.isLoading && state.readings.isEmpty()) {
            item { CircularProgressIndicator(Modifier.semantics { contentDescription = "Loading readings" }) }
        }
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text("Live sensors", Modifier.weight(1f), color = Ink, style = MaterialTheme.typography.titleLarge)
                TextButton(onClick = onOpenAlerts) { Text("Alerts") }
            }
        }
        items(state.readings.chunked(2)) { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { SenseoraSensorCard(it, Modifier.weight(1f)) }
                if (row.size == 1) Spacer(Modifier.weight(1f))
            }
        }
        item {
            OutlinedCard(Modifier.fillMaxWidth(), colors = CardDefaults.outlinedCardColors(containerColor = Color.White)) {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Temperature trend", color = Ink, style = MaterialTheme.typography.titleMedium)
                    state.lastUpdated?.let { Text("Last updated $it", color = Muted, style = MaterialTheme.typography.bodySmall) }
                    SenseoraTemperatureChart(state.temperatureTrend)
                }
            }
        }
    }
}

@Composable
fun SenseoraTemperatureChart(values: List<Float>, modifier: Modifier = Modifier) {
    val points = values.takeLast(24).filter { it.isFinite() }
    if (points.isEmpty()) {
        Text("No temperature history yet.", modifier, color = Muted)
        return
    }
    val low = points.minOrNull() ?: return
    val high = points.maxOrNull() ?: return
    val latest = points.last()
    Canvas(modifier.fillMaxWidth().height(90.dp).semantics {
        contentDescription = "Temperature trend. Latest $latest degrees Celsius."
    }) {
        val top = 8.dp.toPx()
        val chartHeight = size.height - top * 2
        for (grid in 0..3) {
            val y = top + chartHeight * grid / 3
            drawLine(Border, Offset(0f, y), Offset(size.width, y), 1.dp.toPx())
        }
        val range = (high - low).coerceAtLeast(1f)
        fun point(index: Int): Offset {
            val x = if (points.size == 1) size.width / 2 else size.width * index / (points.size - 1)
            val y = top + chartHeight * (0.5f + ((low + high) / 2 - points[index]) / range)
            return Offset(x, y)
        }
        for (index in 1 until points.size) drawLine(Teal, point(index - 1), point(index), 2.dp.toPx())
        drawCircle(Teal, radius = 3.dp.toPx(), center = point(points.lastIndex))
    }
    Text("Latest: $latest °C", color = Muted, style = MaterialTheme.typography.bodySmall)
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SenseoraAlertsScreen(
    state: AlertsUiState,
    selectedSeverity: AlertSeverity?,
    onSeverityChange: (AlertSeverity?) -> Unit,
    onBack: () -> Unit,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val visible = state.alerts.filter { selectedSeverity == null || it.severity == selectedSeverity }
    LazyColumn(
        modifier.fillMaxSize().background(Mist).safeDrawingPadding(),
        contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            TextButton(onClick = onBack) { Text("Back to overview") }
            Text("Alerts", color = Ink, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            Text("Review recent events and which sensor needs attention.", color = Muted)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                FilterChip(selectedSeverity == null, { onSeverityChange(null) }, { Text("All") })
                AlertSeverity.entries.forEach { severity ->
                    FilterChip(selectedSeverity == severity, { onSeverityChange(severity) }, { Text(severity.name) })
                }
            }
        }
        if (state.error != null) item {
            Text(state.error, color = Danger)
            TextButton(onClick = onRetry) { Text("Retry") }
        }
        if (state.isLoading) item { CircularProgressIndicator(Modifier.semantics { contentDescription = "Loading alerts" }) }
        if (visible.isEmpty() && !state.isLoading && state.error == null) item {
            Text("No alerts for this filter.", color = Muted)
        }
        items(visible, key = { it.id }) { alert ->
            val (color, background) = when (alert.severity) {
                AlertSeverity.Critical -> Danger to DangerBackground
                AlertSeverity.Warning -> Warning to WarningBackground
                AlertSeverity.Info -> Teal to SurfaceTint
            }
            OutlinedCard(Modifier.fillMaxWidth(), colors = CardDefaults.outlinedCardColors(containerColor = Color.White)) {
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatusPill(alert.severity.name, color, background)
                    Text(alert.title, color = Ink, style = MaterialTheme.typography.titleMedium)
                    Text(alert.reason, color = Muted)
                    Text(alert.timeLabel, color = Muted, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}

@Preview(showBackground = true, widthDp = 390, heightDp = 844)
@Composable
private fun SplashPreview() = SenseoraTheme { SenseoraSplashScreen({}) }

@Preview(showBackground = true, widthDp = 390, heightDp = 844)
@Composable
private fun DashboardPreview() = SenseoraTheme {
    SenseoraDashboardScreen(
        state = DashboardUiState(
            readings = listOf(
                SensorReading(SensorKind.Temperature, "24.5"), SensorReading(SensorKind.Humidity, "48"),
                SensorReading(SensorKind.Gas, "860", isElevated = true), SensorReading(SensorKind.Energy, "320"),
            ),
            temperatureTrend = listOf(22f, 23.1f, 23.8f, 23.6f, 24.5f),
            lastUpdated = "14:05", isDemo = true,
        ),
        onOpenAlerts = {}, onRetry = {},
    )
}

@Preview(showBackground = true, widthDp = 390, heightDp = 844)
@Composable
private fun AlertsPreview() = SenseoraTheme {
    SenseoraAlertsScreen(
        state = AlertsUiState(listOf(
            SensorAlertUi("demo-gas", "Gas level above threshold", "Kitchen · 860 ppm", "14:05", AlertSeverity.Critical),
            SensorAlertUi("demo-energy", "High energy usage", "Main meter · 1,450 W", "12:42", AlertSeverity.Warning),
        )),
        selectedSeverity = null, onSeverityChange = {}, onBack = {}, onRetry = {},
    )
}
