import type { WorkSetInput } from '@heavy-duty/game'
import { and, asc, desc, eq, gt, gte, isNotNull, isNull } from 'drizzle-orm'
import type { Database } from '../../db/connection.js'
import { exercises, informedOneRepMaxes, workoutSets } from '../../db/schema.js'

export type InformedOneRepMaxRow = { exerciseId: string; oneRepMaxG: number; informedAt: string }

export type PrescriptionExerciseRow = { id: string; slug: string; kind: 'reps' | 'time' }

export function findActiveExerciseForPrescription(
  db: Database,
  slug: string,
): PrescriptionExerciseRow | undefined {
  return db
    .select({ id: exercises.id, slug: exercises.slug, kind: exercises.kind })
    .from(exercises)
    .where(and(eq(exercises.slug, slug), isNull(exercises.archivedAt)))
    .get()
}

export function upsertInformedOneRepMax(db: Database, row: InformedOneRepMaxRow): void {
  db.insert(informedOneRepMaxes)
    .values(row)
    .onConflictDoUpdate({
      target: informedOneRepMaxes.exerciseId,
      set: { oneRepMaxG: row.oneRepMaxG, informedAt: row.informedAt },
    })
    .run()
}

export function findInformedOneRepMax(
  db: Database,
  exerciseId: string,
): InformedOneRepMaxRow | undefined {
  return db
    .select({
      exerciseId: informedOneRepMaxes.exerciseId,
      oneRepMaxG: informedOneRepMaxes.oneRepMaxG,
      informedAt: informedOneRepMaxes.informedAt,
    })
    .from(informedOneRepMaxes)
    .where(eq(informedOneRepMaxes.exerciseId, exerciseId))
    .get()
}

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
    })
    .from(workoutSets)
    .where(and(workSetWhere(exerciseId), gte(workoutSets.performedAt, from)))
    .orderBy(asc(workoutSets.performedAt), asc(workoutSets.setNumber))
    .all()
    .map((set) => ({ ...set, reps: set.reps as number, rpeTenths: null }))
}
