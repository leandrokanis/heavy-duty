import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { setOneRepMax } from '../../modules/prescription/one-rep-max.service.js'
import {
  OneRepMaxSchema,
  SetOneRepMaxInputSchema,
} from '../../modules/prescription/prescription.schemas.js'
import type { ToolDeps } from './index.js'
import { runTool } from './tool-result.js'

export function registerPrescriptionTools(server: McpServer, { db, now }: ToolDeps): void {
  server.registerTool(
    'set_one_rep_max',
    {
      description:
        'Inform the one rep max (1RM) of a "reps" exercise, the base of the load of an exercise with a range of the one rep max in the program (see add_planned_exercise). Applies at once, with no preview, and replaces the value informed before; no workout changes. exerciseSlug is a slug from list_exercises; oneRepMaxG is the one rep max in grams, an integer above 0 (140 kg = 140000). A "time" exercise is refused with one_rep_max_reps_only and an invalid value with one_rep_max_invalid. The informed value counts only while the exercise has no work set with reps and load in the history; after that the sets are the source. Returns exerciseSlug, oneRepMaxG (the one rep max in use now, null with none), source ("informed" or "sets"), informedOneRepMaxG and informedAt (the clock of the API, a UTC instant in ISO 8601).',
      inputSchema: SetOneRepMaxInputSchema,
      outputSchema: OneRepMaxSchema,
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    (input) => runTool(() => setOneRepMax(db, input, now())),
  )
}
