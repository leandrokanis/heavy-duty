import { and, asc, eq, isNull } from 'drizzle-orm'
import type { Database } from '../../db/connection.js'
import { exercises, informedOneRepMaxes } from '../../db/schema.js'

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

export type RepsExerciseRow = { id: string; slug: string; name: string }

// The active reps exercises, by name; with a slug, only that exercise.
export function listActiveRepsExercises(db: Database, slug?: string): RepsExerciseRow[] {
  return db
    .select({ id: exercises.id, slug: exercises.slug, name: exercises.name })
    .from(exercises)
    .where(
      and(
        eq(exercises.kind, 'reps'),
        isNull(exercises.archivedAt),
        slug === undefined ? undefined : eq(exercises.slug, slug),
      ),
    )
    .orderBy(asc(exercises.name))
    .all()
}
