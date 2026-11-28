import { createDemoTelemetry, demoAssistant } from './demo'
import type { AssistantAdapter, TelemetryAdapter } from './model'
import { createDemoRooms } from './rooms'
import type { RoomsAdapter } from './rooms'

// Replace these adapters with the team implementations once their interfaces are available.
export const services: {
  telemetry: TelemetryAdapter
  assistant: AssistantAdapter
  rooms: RoomsAdapter
  demoRooms: boolean
  demoTelemetry: boolean
  demoAssistant: boolean
} = {
  telemetry: createDemoTelemetry(),
  assistant: demoAssistant,
  rooms: createDemoRooms(),
  demoRooms: true,
  demoTelemetry: true,
  demoAssistant: true,
}

