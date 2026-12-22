import type { WorkSetInput } from '@heavy-duty/game'
import { and, asc, desc, eq, gt, gte, isNotNull } from 'drizzle-orm'
import type { Database } from '../../db/connection.js'
import { workoutSets } from '../../db/schema.js'

const workSetWhere = (exerciseId: string) =>
  and(eq(workoutSets.exerciseId, exerciseId), isNotNull(workoutSets.reps), gt(workoutSets.loadG, 0))

// The work sets with reps and load of the exercise in the days that end at its last one, in time order.
export function listRecentWorkSets(
  db: Database,
  exerciseId: string,
  windowDays: number,
): WorkSetInput[] {
  const last = db
    .select({ performedAt: workoutSets.performedAt })
    .from(workoutSets)
    .where(workSetWhere(exerciseId))
    .orderBy(desc(workoutSets.performedAt))
    .limit(1)
    .get()
  if (!last) return []
  const from = new Date(Date.parse(last.performedAt) - windowDays * 86_400_000).toISOString()
  return db
    .select({
      performedAt: workoutSets.performedAt,
      loadG: workoutSets.loadG,
      reps: workoutSets.reps,
      rpeTenths: workoutSets.rpeTenths,
    })
    .from(workoutSets)
    .where(and(workSetWhere(exerciseId), gte(workoutSets.performedAt, from)))
    .orderBy(asc(workoutSets.performedAt), asc(workoutSets.setNumber))
    .all()
    .map((set) => ({ ...set, reps: set.reps as number }))
}
