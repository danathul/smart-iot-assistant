# SENSEORA

**Intelligence That Watches Over**

Responsive React, Vite, and TypeScript frontend for SENSEORA.
The approved light theme uses mist backgrounds, white cards, teal controls, and distinct status colors.

[Figma design and prototype](https://www.figma.com/design/tG1inuztzjnfehjM9DqThk) · The running app includes the newer room and alert interactions.

## Start the demo

Use Node.js 22.12+ or a current LTS release. Clone the repository and run these commands from the project folder.

```sh
git clone https://github.com/danathul/smart-iot-assistant.git
cd smart-iot-assistant
npm ci
npm run dev
```

On Windows PowerShell, use `npm.cmd ci` and `npm.cmd run dev` if running scripts is disabled. Stop the dev server with Ctrl+C before reinstalling dependencies. After the first install, use the dev command on its own.

Open the local URL printed by Vite. The dashboard opens on home status and sensor readings. Open **Rooms** to choose any of the seven rooms on the floor plan or from its card. Lights, A/C, setpoint, and fan controls update the demo without reloading. Room and scenario changes are kept for the running session. Run `npm run build` to generate the production build in `dist/`.

Select **Enter room** to control the same room from an interior scene with a live lighting layer. Alert sound is enabled by default. The browser may require a click or keypress before it can play. New warnings and critical alerts play a roughly three-second alarm, and opening **Rooms** reminds you of an active room incident. The affected room pulses red until the incident clears. **Settings → Alert sound** offers a sound test and a persistent mute switch.

## Demo walkthrough

1. **Overview** shows home safety first, then the four sensor readings and the temperature trend.
2. **Rooms** opens the seven-room floor plan. Select a room or its card to control its light, A/C, target temperature, and fan speed. Select **Enter room** to see those same controls over the room scene.
3. **Simulator → Gas Leak** raises the gas reading to **860 ppm** and plays a roughly three-second alarm. Select **Open kitchen** in the notification, or open **Rooms → Inspect kitchen**. The kitchen pulses red on the floor plan while the alert is active. Return to the simulator and choose **Normal** to clear the room warning. **High Temp** highlights the living room. **High Energy** is a whole-home warning.
4. **Analytics** shows history, status, and the last update for the selected sensor. **Alerts** lists recent events and supports severity filters.
5. **Assistant** accepts typed or suggested questions about the current readings. **Response settings** shows demo execution details. With the tab open, the demo also works after a network disconnect.
6. **Settings → Alert sound** offers **Test alert sound** and **Mute alerts**. Sound starts enabled. If the browser blocks playback before interaction, the first click or keypress allows it.

The simulator, room readings, and assistant use local demo data until the team connects the adapters below.

## Handoff to the Firebase and AI owners

This repository delivers the frontend and its demo data. Member 2 owns Firebase integration and hosting, and Member 3 owns AI integration. The adapter types are in `src/model.ts`. Each owner can replace their implementation in `src/services.ts` and switch its demo flag to false after connecting the real service.

### Member 2 · Firebase

- `getSensorReadings()` returns an initial `Snapshot`.
- `subscribeToReadings(next, error)` streams `Snapshot` updates and returns an unsubscribe function.
- `getSensorHistory(sensor)` returns `HistoryPoint[]` for the last 24 hours.
- `setScenario(scenario)` applies a scenario and resolves when accepted. Publish the resulting reading and alert updates through the subscriptions.
- `subscribeToAlerts(next, error)` streams newest-first `SensorAlert[]` and returns an unsubscribe function. Alert IDs should be unique.

Normalize Firestore timestamps to ISO 8601 strings and readings to the units declared in `src/model.ts`. Ensure the display thresholds match the backend rules. Publish the verified build from `dist/` using the team's Firebase Hosting project. The hash-based routes work without history fallback rewrites.

For room-level telemetry, implement `RoomsAdapter` from `src/rooms.ts` and assign it to `services.rooms`. Its `subscribe(next, error)` should stream all seven room IDs with state and temperature history, and return the Firestore unsubscribe callback. Its `update(roomId, command)` writes only the supplied controls (light, cooling, target or fan). Publish confirmed device state through the subscription. Room controls are currently independent of the whole-home Simulator scenarios. Set `demoRooms` to false after connecting the live room service.

For room-specific alerts, set `roomId` and stream `active: true` while the incident is ongoing. Update it to `active: false` when the incident resolves. Leave `roomId` unset for whole-home events.

### Member 3 · AI

Implement `askAssistant(question, sensorContext, preferredMode)` with the project's provider. If the team function accepts two arguments, wrap it and treat the third argument as a UI preference only. Return the true provider execution mode (`ON_DEVICE` or `IN_CLOUD`), measured `latencyMs`, and ISO `readingTimestamp` for the source reading. The UI displays response metadata from this return value.

## Verify

```sh
npm run build
npx playwright install chromium
npm test
```

The Playwright suite covers desktop and mobile navigation, all scenario states, room controls, the room alarm and deep link, analytics, chat, and the offline demo.


