import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { workoutSets } from '../../db/schema.js'
import { createProgramTestApp } from '../../test/programs.js'
import { recordWorkout } from '../../test/workouts.js'
import { addExercise } from '../catalog/exercise.service.js'
import { addMuscle } from '../catalog/muscle.service.js'
import { addPlannedExercise, addProgramDay, createProgram } from '../programs/program.service.js'
import type { Today, TodayExercise } from './workouts.schemas.js'

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000801'
// The test clock starts at 2026-11-21T10:00:00.000Z.
const STARTED_AT = '2026-11-21T18:30:00.000Z'

// Letter A with agachamento-livre (4 x 4 at 60 kg, RPE 7, 75% to 80%) and rosca-direta
// (3 x 10 at 12 kg, no range).
function givenProgram() {
  const testApp = createProgramTestApp()
  const { db, clock } = testApp
  addMuscle(db, { name: 'vasto lateral', muscleGroupSlug: 'quadriceps' })
  addMuscle(db, { name: 'bíceps braquial', muscleGroupSlug: 'biceps' })
  addExercise(db, {
    name: 'Agachamento livre',
    kind: 'reps',
    primaryMuscleSlugs: ['vasto-lateral'],
  })
  addExercise(db, { name: 'Rosca direta', kind: 'reps', primaryMuscleSlugs: ['biceps-braquial'] })
  const program = createProgram(db, { name: 'Programa 1', goal: 'strength' }, clock.now())
  addProgramDay(db, program.id, { letter: 'A' }, clock.now())
  addPlannedExercise(
    db,
    program.id,
    'A',
    {
      exerciseSlug: 'agachamento-livre',
      sets: 4,
      targetReps: 4,
      loadG: 60000,
      restSeconds: 180,
      targetRpeTenths: 70,
      oneRepMaxMinPermille: 750,
      oneRepMaxMaxPermille: 800,
    },
    clock.now(),
  )
  addPlannedExercise(
    db,
    program.id,
    'A',
    { exerciseSlug: 'rosca-direta', sets: 3, targetReps: 10, loadG: 12000, restSeconds: 90 },
    clock.now(),
  )
  return { ...testApp, programId: program.id }
}

type Fixture = ReturnType<typeof givenProgram>

// 105 kg x 10 at RPE 10 estimates 140 kg; the curl was 14 kg.
function givenPastWorkout(fixture: Fixture, startedAt: string) {
  recordWorkout(
    fixture.db,
    {
      programId: fixture.programId,
      letter: 'A',
      startedAt,
      sets: [
        { exerciseSlug: 'agachamento-livre', loadG: 105000, reps: 10, rpeTenths: 100 },
        { exerciseSlug: 'rosca-direta', loadG: 14000, reps: 10 },
      ],
    },
    fixture.clock.now(),
  )
}

async function todayExercise(fixture: Fixture, slug: string): Promise<TodayExercise> {
  const today = (await (await fixture.app.request('/api/today')).json()) as Today
  return today.days[0]?.exercises.find((planned) => planned.exercise.slug === slug) as TodayExercise
}

async function postSquatSet(fixture: Fixture, setNumber: number, loadG: number, rpeTenths: number) {
  const squat = await todayExercise(fixture, 'agachamento-livre')
  const response = await fixture.app.request(`/api/workouts/${WORKOUT_ID}/sets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: `0193a1b2-0000-7000-8000-00000000090${setNumber}`,
      workout: { programId: fixture.programId, letter: 'A', startedAt: STARTED_AT },
      plannedExerciseId: squat.plannedExerciseId,
      exerciseId: squat.exercise.id,
      setNumber,
      loadG,
      reps: 4,
      rpeTenths,
      performedAt: `2026-11-21T18:3${setNumber}:00.000Z`,
    }),
  })
  expect(response.status).toBe(201)
}

function frozenLoadsOf(fixture: Fixture): (number | null)[] {
  return fixture.db
    .select({ plannedLoadG: workoutSets.plannedLoadG })
    .from(workoutSets)
    .where(eq(workoutSets.workoutId, WORKOUT_ID))
    .orderBy(workoutSets.setNumber)
    .all()
    .map((set) => set.plannedLoadG)
}

describe('Given a workout 20 days before now', () => {
  describe('When GET /api/today is read', () => {
    it('Then agachamento-livre comes back at the range on 126 kg, 95 kg, and rosca-direta at 12.5 kg', async () => {
      const fixture = givenProgram()
      givenPastWorkout(fixture, '2026-11-01T10:00:00.000Z')

      const squat = await todayExercise(fixture, 'agachamento-livre')
      const curl = await todayExercise(fixture, 'rosca-direta')

      expect([
        { comeback: squat.comeback, loadG: squat.loadG, loadSource: squat.loadSource },
        { comeback: curl.comeback, loadG: curl.loadG, loadSource: curl.loadSource },
      ]).toEqual([
        { comeback: true, loadG: 95000, loadSource: 'one_rep_max' },
        { comeback: true, loadG: 12500, loadSource: 'last_workout' },
      ])
    })
  })
})

describe('Given a workout 5 days before now', () => {
  describe('When GET /api/today is read', () => {
    it('Then nothing comes back and the loads are the usual ones', async () => {
      const fixture = givenProgram()
      givenPastWorkout(fixture, '2026-11-16T10:00:00.000Z')

      const squat = await todayExercise(fixture, 'agachamento-livre')
      const curl = await todayExercise(fixture, 'rosca-direta')

      expect([
        { comeback: squat.comeback, loadG: squat.loadG },
        { comeback: curl.comeback, loadG: curl.loadG },
      ]).toEqual([
        { comeback: false, loadG: 105000 },
        { comeback: false, loadG: 14000 },
      ])
    })
  })
})

describe('Given agachamento-livre back from a pause of 40 days', () => {
  describe('When the first set is recorded and then the second, after 95 kg x 4 at RPE 9', () => {
    it('Then the first freezes 95 kg and the second 85 kg, by the 1RM of the first', async () => {
      const fixture = givenProgram()
      givenPastWorkout(fixture, '2026-10-12T10:00:00.000Z')

      await postSquatSet(fixture, 1, 95000, 90)
      await postSquatSet(fixture, 2, 85000, 70)

      expect(frozenLoadsOf(fixture)).toEqual([95000, 85000])
    })
  })
})
