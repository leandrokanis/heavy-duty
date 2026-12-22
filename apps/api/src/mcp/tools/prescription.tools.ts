import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { listOneRepMaxes, setOneRepMax } from '../../modules/prescription/one-rep-max.service.js'
import {
  ListOneRepMaxesInputSchema,
  OneRepMaxListSchema,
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

  server.registerTool(
    'list_one_rep_maxes',
    {
      description:
        'List the one rep max (1RM) in use now of each active "reps" exercise that has one, by exercise name; read only. The 1RM is the estimate by the recent work sets when the exercise has any: Epley with the reps in reserve of each set (a set with no RPE counts as RPE 10, a set further than 12 reps from failure is left out), averaged over the 28 days before now with more weight for the newer sets. With no work set in the history, the informed 1RM (set_one_rep_max) counts; an exercise with neither is left out. exerciseSlug, optional, lists one exercise only (a slug from list_exercises; one not in the catalog is refused with exercise_not_found). Returns oneRepMaxes, each with exerciseSlug, exerciseName, oneRepMaxG (grams), source ("sets" or "informed"), setCount (the sets in the estimate, 0 for the informed one), lastSetAt (the last work set before now, a UTC instant in ISO 8601, null with none) and informedOneRepMaxG (null with none).',
      inputSchema: ListOneRepMaxesInputSchema,
      outputSchema: OneRepMaxListSchema,
      annotations: { readOnlyHint: true, destructiveHint: false },
    },
    (input) => runTool(() => listOneRepMaxes(db, input, now())),
  )
}
