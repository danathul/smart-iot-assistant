# SENSEORA Android UI

Member 1 handoff for the native Android splash, dashboard, sensor cards, temperature chart, and alerts screen.

## Integrate into the Android app

1. Copy `src/main/java/com/senseora/ui/` into the Kotlin app module's `app/src/main/java/com/senseora/ui/`.
2. Ensure the app module uses Jetpack Compose, Compose Foundation, Material 3, and `ui-tooling-preview`. Add `ui-tooling` to the debug build for Android Studio previews. Use the versions selected by the Android project owner.
3. Wrap the screen destinations in `SenseoraTheme`. The Navigation owner can wire these entry points:

| Destination | Composable | Wiring |
| --- | --- | --- |
| Splash | `SenseoraSplashScreen` | `onOpenDashboard` navigates to Overview |
| Overview | `SenseoraDashboardScreen` | Supply `DashboardUiState` from the latest Firestore readings, plus alert navigation and retry callbacks |
| Alerts | `SenseoraAlertsScreen` | Supply `AlertsUiState`, the selected severity (null for All), its change handler, back and retry callbacks |

The screen models are in `SenseoraUiModels.kt`. Map Firebase data into them in the Android data layer. The previews include sample readings and alert cards. Format sensor values and timestamps before passing them into the UI, order temperature history oldest-first, and give each alert a unique ID.

`Senseora-Android-Screens.svg` is the design reference for the three Compose screens. `Senseora-Android-All-Screens.svg` is the expanded visual plan, including Rooms, room details and simulation, climate, analytics, Assistant, Simulator and Settings. The expanded artboards are design references. Android Studio can preview the implemented Compose screens after copying the sources into the configured app module.
