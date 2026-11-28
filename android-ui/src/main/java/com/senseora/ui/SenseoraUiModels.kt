package com.senseora.ui

enum class SensorKind(val unit: String) {
    Temperature("°C"),
    Humidity("%"),
    Gas("ppm"),
    Energy("W"),
}

enum class AlertSeverity { Critical, Warning, Info }

data class SensorReading(
    val kind: SensorKind,
    val value: String,
    val isElevated: Boolean = false,
)

data class SensorAlertUi(
    val id: String,
    val title: String,
    val reason: String,
    val timeLabel: String,
    val severity: AlertSeverity,
)

data class DashboardUiState(
    val readings: List<SensorReading> = emptyList(),
    val temperatureTrend: List<Float> = emptyList(),
    val lastUpdated: String? = null,
    val isLoading: Boolean = false,
    val error: String? = null,
    val isDemo: Boolean = false,
)

data class AlertsUiState(
    val alerts: List<SensorAlertUi> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
)
