import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Database } from '../../db/connection.js'
import type { NoticeChannelsConfigured } from '../../modules/system/system-status.service.js'
import { registerCatalogTools } from './catalog.tools.js'
import { registerMedalTools } from './medals.tools.js'
import { registerNotificationTools } from './notifications.tools.js'
import { registerPeriodTools } from './periods.tools.js'
import { registerPrescriptionTools } from './prescription.tools.js'
import { registerProgramTools } from './programs.tools.js'
import { registerSystemTools } from './system.tools.js'
import { registerWindowTools } from './windows.tools.js'
import { registerWorkoutTools } from './workouts.tools.js'

export type ToolDeps = {
  db: Database
  now: () => Date
  noticeChannels?: NoticeChannelsConfigured
  // The zone of the weeks and periods of the server; NOTICE_TIME_ZONE by default (ADR-039).
  timeZone?: string
}

export type ToolRegistration = (server: McpServer, deps: ToolDeps) => void

export const toolRegistrations: readonly ToolRegistration[] = [
  registerCatalogTools,
  registerProgramTools,
  registerSystemTools,
  registerWindowTools,
  registerWorkoutTools,
  registerNotificationTools,
  registerPeriodTools,
  registerMedalTools,
  registerPrescriptionTools,
]

export function registerTools(server: McpServer, deps: ToolDeps): void {
  for (const register of toolRegistrations) {
    register(server, deps)
  }
}
