import { defineConfig, devices } from '@playwright/test'
import { defineBddConfig } from 'playwright-bdd'
import { API_DATA_DIR, API_DATABASE_PATH } from './steps/api-server.js'
import { API_BASE_URL, API_PORT, APP_BASE_URL, APP_PORT } from './steps/catalog-api.js'

const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 3102)
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`
// WebAuthn rejects an IP address as RP ID, so the browser uses localhost (ADR-019).
const baseURL = APP_BASE_URL

// A fresh database per run keeps the catalog scenarios repeatable.
const apiDataDir = API_DATA_DIR
const apiDatabasePath = API_DATABASE_PATH

const CATALOG_MUSCLES_SPEC = /catalog-muscles\.feature\.spec\.js$/
const PROGRAMS_SPEC = /programs\.feature\.spec\.js$/
const PROGRAMS_EDIT_SPEC = /programs-edit\.feature\.spec\.js$/
const TODAY_WORKOUT_SPEC = /today-workout\.feature\.spec\.js$/
const ONE_TAP_SET_SPEC = /one-tap-set\.feature\.spec\.js$/
const REST_TIMER_SPEC = /rest-timer\.feature\.spec\.js$/
const OFFLINE_SETS_SPEC = /offline-sets\.feature\.spec\.js$/
const WORKOUT_SEQUENCE_SPEC = /workout-sequence\.feature\.spec\.js$/
const SKIP_EXERCISE_SPEC = /skip-exercise\.feature\.spec\.js$/
const REVIEW_DONE_EXERCISE_SPEC = /review-done-exercise\.feature\.spec\.js$/
const TIMED_EXERCISE_SPEC = /timed-exercise\.feature\.spec\.js$/
const DRAG_ADJUST_SPEC = /drag-adjust\.feature\.spec\.js$/
const CORRECT_LAST_SET_SPEC = /correct-last-set\.feature\.spec\.js$/
const LIST_WORKOUTS_SPEC = /list-workouts\.feature\.spec\.js$/
const EDIT_REMOVE_WORKOUT_SPEC = /edit-remove-workout\.feature\.spec\.js$/
const GROUP_VOLUME_SPEC = /group-volume\.feature\.spec\.js$/
const WINDOW_SIMULATION_SPEC = /window-simulation\.feature\.spec\.js$/
const GROUP_WINDOW_SPEC = /group-window\.feature\.spec\.js$/
const WINDOW_ON_TODAY_SPEC = /window-on-today\.feature\.spec\.js$/
const REOPEN_ON_FINISH_SPEC = /reopen-on-finish\.feature\.spec\.js$/
const WORKOUT_HISTORY_SPEC = /workout-history\.feature\.spec\.js$/
const DISCARD_WORKOUT_SPEC = /discard-workout\.feature\.spec\.js$/
const WORKOUT_DURATION_SPEC = /workout-duration\.feature\.spec\.js$/
const DELETE_WORKOUT_SPEC = /delete-workout\.feature\.spec\.js$/
const PERSONAL_RECORDS_SPEC = /personal-records\.feature\.spec\.js$/
const SET_POINTS_SPEC = /set-points\.feature\.spec\.js$/
const GROUP_LEVELS_SPEC = /group-levels\.feature\.spec\.js$/
const GROUP_LEVEL_SPEC = /group-level\.feature\.spec\.js$/
const COOLING_LEVEL_SPEC = /cooling-level\.feature\.spec\.js$/
const WINDOWS_USED_SPEC = /windows-used\.feature\.spec\.js$/
const WEEKLY_GOAL_SPEC = /weekly-goal\.feature\.spec\.js$/
const MUSCLE_MEMORY_SPEC = /muscle-memory\.feature\.spec\.js$/
const OVERALL_LEVEL_SPEC = /overall-level\.feature\.spec\.js$/
const WINDOW_SUGGESTION_SPEC = /window-suggestion\.feature\.spec\.js$/
const BODY_MAP_SPEC = /body-map\.feature\.spec\.js$/
const PERIODS_SPEC = /periods\.feature\.spec\.js$/
const WEEK_STREAK_SPEC = /week-streak\.feature\.spec\.js$/
const PERSONAL_RANKING_SPEC = /personal-ranking\.feature\.spec\.js$/
const PERIOD_SNAPSHOT_SPEC = /period-snapshot\.feature\.spec\.js$/
const MEDALS_SPEC = /medals\.feature\.spec\.js$/
const WEEKLY_DIGEST_SPEC = /weekly-digest\.feature\.spec\.js$/
const INSTANT_NAVIGATION_SPEC = /instant-navigation\.feature\.spec\.js$/
const EFFORT_PRESCRIPTION_SPEC = /effort-prescription\.feature\.spec\.js$/
const SET_RPE_SPEC = /set-rpe\.feature\.spec\.js$/
const ONE_REP_MAX_SPEC = /one-rep-max\.feature\.spec\.js$/
const EFFORT_POINTS_SPEC = /effort-points\.feature\.spec\.js$/
const WARMUP_SETS_SPEC = /warmup-sets\.feature\.spec\.js$/
const COMEBACK_LOAD_SPEC = /comeback-load\.feature\.spec\.js$/
const WORKOUT_SCREEN_FIT_SPEC = /workout-screen-fit\.feature\.spec\.js$/

const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  // The fixtures file must be listed so bddgen can find the shared custom test.
  steps: ['steps/**/*.steps.ts', 'steps/**/*-fixtures.ts'],
})

export default defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    // The muscle scenarios expect a fresh catalog; the exercise scenarios then reuse
    // those muscles in the same database, so the muscle scenarios run first.
    {
      name: 'catalog-muscles',
      testMatch: CATALOG_MUSCLES_SPEC,
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'mobile',
      testIgnore: [
        CATALOG_MUSCLES_SPEC,
        PROGRAMS_SPEC,
        PROGRAMS_EDIT_SPEC,
        TODAY_WORKOUT_SPEC,
        ONE_TAP_SET_SPEC,
        REST_TIMER_SPEC,
        OFFLINE_SETS_SPEC,
        WORKOUT_SEQUENCE_SPEC,
        SKIP_EXERCISE_SPEC,
        REVIEW_DONE_EXERCISE_SPEC,
        TIMED_EXERCISE_SPEC,
        DRAG_ADJUST_SPEC,
        CORRECT_LAST_SET_SPEC,
        LIST_WORKOUTS_SPEC,
        EDIT_REMOVE_WORKOUT_SPEC,
        GROUP_VOLUME_SPEC,
        WINDOW_SIMULATION_SPEC,
        GROUP_WINDOW_SPEC,
        WINDOW_ON_TODAY_SPEC,
        REOPEN_ON_FINISH_SPEC,
        WORKOUT_HISTORY_SPEC,
        DISCARD_WORKOUT_SPEC,
        WORKOUT_DURATION_SPEC,
        DELETE_WORKOUT_SPEC,
        PERSONAL_RECORDS_SPEC,
        SET_POINTS_SPEC,
        GROUP_LEVELS_SPEC,
        GROUP_LEVEL_SPEC,
        COOLING_LEVEL_SPEC,
        WINDOWS_USED_SPEC,
        WEEKLY_GOAL_SPEC,
        MUSCLE_MEMORY_SPEC,
        OVERALL_LEVEL_SPEC,
        WINDOW_SUGGESTION_SPEC,
        BODY_MAP_SPEC,
        PERIODS_SPEC,
        WEEK_STREAK_SPEC,
        PERSONAL_RANKING_SPEC,
        PERIOD_SNAPSHOT_SPEC,
        MEDALS_SPEC,
        WEEKLY_DIGEST_SPEC,
        INSTANT_NAVIGATION_SPEC,
        EFFORT_PRESCRIPTION_SPEC,
        SET_RPE_SPEC,
        ONE_REP_MAX_SPEC,
        EFFORT_POINTS_SPEC,
        WARMUP_SETS_SPEC,
        COMEBACK_LOAD_SPEC,
        WORKOUT_SCREEN_FIT_SPEC,
      ],
      dependencies: ['catalog-muscles'],
      use: { ...devices['Pixel 7'] },
    },
    // Program scenarios change the single active program, so they run one at a time, and
    // after the exercise scenarios that expect a 201 for the exercises they register.
    {
      name: 'programs',
      testMatch: PROGRAMS_SPEC,
      fullyParallel: false,
      dependencies: ['mobile'],
      use: { ...devices['Pixel 7'] },
    },
    // A project of its own keeps the edit scenarios off the active program while the
    // creation scenarios run: fullyParallel false still runs two files side by side.
    {
      name: 'programs-edit',
      testMatch: PROGRAMS_EDIT_SPEC,
      fullyParallel: false,
      dependencies: ['programs'],
      use: { ...devices['Pixel 7'] },
    },
    // Runs alone: it clears the fixture workouts and deactivates the programs.
    {
      name: 'today-workout',
      testMatch: TODAY_WORKOUT_SPEC,
      fullyParallel: false,
      dependencies: ['programs-edit'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets in the shared database and clears the workouts, so it runs after the
    // workout of the day and one scenario at a time; each scenario creates its own program.
    {
      name: 'one-tap-set',
      testMatch: ONE_TAP_SET_SPEC,
      fullyParallel: false,
      dependencies: ['today-workout'],
      use: { ...devices['Pixel 7'] },
    },
    // Also records sets and clears the workouts, with its own active program per scenario.
    {
      name: 'rest-timer',
      testMatch: REST_TIMER_SPEC,
      fullyParallel: false,
      dependencies: ['one-tap-set'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets, clears the workouts and reads the only workout in the database, so it runs
    // alone and one scenario at a time, after the rest timer.
    {
      name: 'offline-sets',
      testMatch: OFFLINE_SETS_SPEC,
      fullyParallel: false,
      dependencies: ['rest-timer'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets, ends workouts and reads their end in the shared database, so it runs alone
    // and one scenario at a time, after the offline sets.
    {
      name: 'workout-sequence',
      testMatch: WORKOUT_SEQUENCE_SPEC,
      fullyParallel: false,
      dependencies: ['offline-sets'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets, skips exercises and reads the skips in the shared database, so it runs alone
    // and one scenario at a time, after the workout sequence.
    {
      name: 'skip-exercise',
      testMatch: SKIP_EXERCISE_SPEC,
      fullyParallel: false,
      dependencies: ['workout-sequence'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets and reads the sheet of the sequence in the shared database, so it runs alone
    // and one scenario at a time, after the skipped exercise.
    {
      name: 'review-done-exercise',
      testMatch: REVIEW_DONE_EXERCISE_SPEC,
      fullyParallel: false,
      dependencies: ['skip-exercise'],
      use: { ...devices['Pixel 7'] },
    },
    // Records timed sets from the clock and reads them in the shared database, so it runs alone
    // and one scenario at a time, after the review of the done exercise.
    {
      name: 'timed-exercise',
      testMatch: TIMED_EXERCISE_SPEC,
      fullyParallel: false,
      dependencies: ['review-done-exercise'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets from adjusted values and reads them in the shared database, so it runs alone
    // and one scenario at a time, after the timed exercise.
    {
      name: 'drag-adjust',
      testMatch: DRAG_ADJUST_SPEC,
      fullyParallel: false,
      dependencies: ['timed-exercise'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets, corrects the last one and reads it in the shared database, so it runs alone
    // and one scenario at a time, after the drag adjust.
    {
      name: 'correct-last-set',
      testMatch: CORRECT_LAST_SET_SPEC,
      fullyParallel: false,
      dependencies: ['drag-adjust'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts in a fixed week of 2025 and reads them back through the MCP, so it runs
    // alone and one scenario at a time, after the correction of the last set.
    {
      name: 'list-workouts',
      testMatch: LIST_WORKOUTS_SPEC,
      fullyParallel: false,
      dependencies: ['correct-last-set'],
      use: { ...devices['Pixel 7'] },
    },
    // Removes a workout of a fixed week of 2025 and refuses an edit through the MCP, so it
    // runs alone and one scenario at a time, after the listing of the workouts.
    {
      name: 'edit-remove-workout',
      testMatch: EDIT_REMOVE_WORKOUT_SPEC,
      fullyParallel: false,
      dependencies: ['list-workouts'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets in a fixed week of 2025 and reads the volume by muscle group through the
    // MCP, so it runs alone and one scenario at a time, after the edit and removal of workouts.
    {
      name: 'group-volume',
      testMatch: GROUP_VOLUME_SPEC,
      fullyParallel: false,
      dependencies: ['edit-remove-workout'],
      use: { ...devices['Pixel 7'] },
    },
    // Records sets in a fixed week of 2025 and simulates the windows through the MCP, so it
    // runs alone and one scenario at a time, after the volume by muscle group.
    {
      name: 'window-simulation',
      testMatch: WINDOW_SIMULATION_SPEC,
      fullyParallel: false,
      dependencies: ['group-volume'],
      use: { ...devices['Pixel 7'] },
    },
    // Records a workout relative to the real clock and reads the window state through the
    // MCP, so it runs alone and one scenario at a time, after the window simulation.
    {
      name: 'group-window',
      testMatch: GROUP_WINDOW_SPEC,
      fullyParallel: false,
      dependencies: ['window-simulation'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock, replaces the active program and reads the
    // badges on the workout of the day, so it runs alone, after the window state.
    {
      name: 'window-on-today',
      testMatch: WINDOW_ON_TODAY_SPEC,
      fullyParallel: false,
      dependencies: ['group-window'],
      use: { ...devices['Pixel 7'] },
    },
    // Plays whole workouts on the real clock and reads the reopening on the finished screen, so
    // it runs alone and one scenario at a time, after the windows on the workout of the day.
    {
      name: 'reopen-on-finish',
      testMatch: REOPEN_ON_FINISH_SPEC,
      fullyParallel: false,
      dependencies: ['window-on-today'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock and reads them on the history screen, so it runs
    // alone and one scenario at a time, after the reopening on the finished screen.
    {
      name: 'workout-history',
      testMatch: WORKOUT_HISTORY_SPEC,
      fullyParallel: false,
      dependencies: ['reopen-on-finish'],
      use: { ...devices['Pixel 7'] },
    },
    // Expects no workout in the database and checks that the discard leaves none, so it runs alone
    // and one scenario at a time, after the history.
    {
      name: 'discard-workout',
      testMatch: DISCARD_WORKOUT_SPEC,
      fullyParallel: false,
      dependencies: ['workout-history'],
      use: { ...devices['Pixel 7'] },
    },
    // Changes the single active program and checks a fixed clock, so it runs alone, after the discard.
    {
      name: 'workout-duration',
      testMatch: WORKOUT_DURATION_SPEC,
      fullyParallel: false,
      dependencies: ['discard-workout'],
      use: { ...devices['Pixel 7'] },
    },
    // Expects no workout in the database and counts the ones left after the removal, so it runs
    // alone and one scenario at a time, after the total time.
    {
      name: 'delete-workout',
      testMatch: DELETE_WORKOUT_SPEC,
      fullyParallel: false,
      dependencies: ['workout-duration'],
      use: { ...devices['Pixel 7'] },
    },
    // Expects no workout in the database, records a past workout and reads the records of the day,
    // so it runs alone and one scenario at a time, after the removal.
    {
      name: 'personal-records',
      testMatch: PERSONAL_RECORDS_SPEC,
      fullyParallel: false,
      dependencies: ['delete-workout'],
      use: { ...devices['Pixel 7'] },
    },
    // Records a workout relative to the real clock to open the window of chest, so it runs alone
    // and one scenario at a time, after the records.
    {
      name: 'set-points',
      testMatch: SET_POINTS_SPEC,
      fullyParallel: false,
      dependencies: ['personal-records'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock and reads the levels through MCP, so it runs
    // alone and one scenario at a time, after the points of the set.
    {
      name: 'group-levels',
      testMatch: GROUP_LEVELS_SPEC,
      fullyParallel: false,
      dependencies: ['set-points'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock and plays sets to climb the levels, so it runs
    // alone and one scenario at a time, after the levels through MCP.
    {
      name: 'group-level',
      testMatch: GROUP_LEVEL_SPEC,
      fullyParallel: false,
      dependencies: ['group-levels'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock so the groups cool, so it runs alone and one
    // scenario at a time, after the levels on the phone.
    {
      name: 'cooling-level',
      testMatch: COOLING_LEVEL_SPEC,
      fullyParallel: false,
      dependencies: ['group-level'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts in fixed weeks of 2025 and counts the windows used through the MCP, so it
    // runs alone and one scenario at a time, after the cooling of the levels.
    {
      name: 'windows-used',
      testMatch: WINDOWS_USED_SPEC,
      fullyParallel: false,
      dependencies: ['cooling-level'],
      use: { ...devices['Pixel 7'] },
    },
    // Sets and replaces the weekly goals, which stay in the database, and reads the week of the
    // phone, so it runs alone and one scenario at a time, after the windows used.
    {
      name: 'weekly-goal',
      testMatch: WEEKLY_GOAL_SPEC,
      fullyParallel: false,
      dependencies: ['windows-used'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock so a group falls below its best level, so it
    // runs alone and one scenario at a time, after the weekly goal.
    {
      name: 'muscle-memory',
      testMatch: MUSCLE_MEMORY_SPEC,
      fullyParallel: false,
      dependencies: ['weekly-goal'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock and reads the overall level on the phone, so it
    // runs alone and one scenario at a time, after the muscle memory.
    {
      name: 'overall-level',
      testMatch: OVERALL_LEVEL_SPEC,
      fullyParallel: false,
      dependencies: ['muscle-memory'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock and reads the suggested letter, so it runs alone
    // and one scenario at a time, after the overall level.
    {
      name: 'window-suggestion',
      testMatch: WINDOW_SUGGESTION_SPEC,
      fullyParallel: false,
      dependencies: ['overall-level'],
      use: { ...devices['Pixel 7'] },
    },
    // Records workouts relative to the real clock and reads the body map, so it runs alone and one
    // scenario at a time, after the suggestion.
    {
      name: 'body-map',
      testMatch: BODY_MAP_SPEC,
      fullyParallel: false,
      dependencies: ['window-suggestion'],
      use: { ...devices['Pixel 7'] },
    },
    // Writes the intention of the single current period and reads it back, so it runs alone and one
    // scenario at a time, after the body map.
    {
      name: 'periods',
      testMatch: PERIODS_SPEC,
      fullyParallel: false,
      dependencies: ['body-map'],
      use: { ...devices['Pixel 7'] },
    },
    // Moves the start of period 1 back, replaces the weekly goals and records workouts relative to
    // the real clock, so it runs alone and one scenario at a time, after the periods.
    {
      name: 'week-streak',
      testMatch: WEEK_STREAK_SPEC,
      fullyParallel: false,
      dependencies: ['periods'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the periods and records workouts relative to the real clock, so it runs alone and
    // one scenario at a time, after the week streak.
    {
      name: 'personal-ranking',
      testMatch: PERSONAL_RANKING_SPEC,
      fullyParallel: false,
      dependencies: ['week-streak'],
      use: { ...devices['Pixel 7'] },
    },
    // Moves the start of period 1 back to freeze two periods and edits a workout through MCP, so it
    // runs alone and one scenario at a time, after the ranking.
    {
      name: 'period-snapshot',
      testMatch: PERIOD_SNAPSHOT_SPEC,
      fullyParallel: false,
      dependencies: ['personal-ranking'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the periods and the medal awards and records workouts relative to the real clock,
    // so it runs alone and one scenario at a time, after the period snapshot.
    {
      name: 'medals',
      testMatch: MEDALS_SPEC,
      fullyParallel: false,
      dependencies: ['period-snapshot'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the periods and the medal awards and records workouts days before the real clock,
    // so it runs alone, after the medals.
    {
      name: 'weekly-digest',
      testMatch: WEEKLY_DIGEST_SPEC,
      fullyParallel: false,
      dependencies: ['medals'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program and clears the workouts, and delays the API on purpose, so it
    // runs alone and one scenario at a time, after the weekly digest.
    {
      name: 'instant-navigation',
      testMatch: INSTANT_NAVIGATION_SPEC,
      fullyParallel: false,
      dependencies: ['weekly-digest'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program, clears the workouts and informs a one rep max that stays in the
    // database, so it runs alone and one scenario at a time, after the instant navigation.
    {
      name: 'effort-prescription',
      testMatch: EFFORT_PRESCRIPTION_SPEC,
      fullyParallel: false,
      dependencies: ['instant-navigation'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program and clears the workouts, so it runs alone and one scenario at a
    // time, after the effort prescription.
    {
      name: 'set-rpe',
      testMatch: SET_RPE_SPEC,
      fullyParallel: false,
      dependencies: ['effort-prescription'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program, clears the workouts and informs a one rep max, so it runs
    // alone and one scenario at a time, after the RPE of each set.
    {
      name: 'one-rep-max',
      testMatch: ONE_REP_MAX_SPEC,
      fullyParallel: false,
      dependencies: ['set-rpe'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program and clears the workouts, so it runs alone and one scenario at a
    // time, after the estimated one rep max.
    {
      name: 'effort-points',
      testMatch: EFFORT_POINTS_SPEC,
      fullyParallel: false,
      dependencies: ['one-rep-max'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program, clears the workouts and reads the sets in the shared database,
    // so it runs alone and one scenario at a time, after the points by the effort.
    {
      name: 'warmup-sets',
      testMatch: WARMUP_SETS_SPEC,
      fullyParallel: false,
      dependencies: ['effort-points'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program and clears the workouts, so it runs alone and one scenario at a
    // time, after the warm-up sets.
    {
      name: 'comeback-load',
      testMatch: COMEBACK_LOAD_SPEC,
      fullyParallel: false,
      dependencies: ['warmup-sets'],
      use: { ...devices['Pixel 7'] },
    },
    // Replaces the active program and clears the workouts, so it runs alone and one scenario at a
    // time, after the reduced load back from a pause.
    {
      name: 'workout-screen-fit',
      testMatch: WORKOUT_SCREEN_FIT_SPEC,
      fullyParallel: false,
      dependencies: ['comeback-load'],
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: [
    // The PWA only exists in the production build (ADR-009): Serwist is off in next dev.
    {
      command: `pnpm --filter @heavy-duty/ui build && pnpm --filter @heavy-duty/ui exec next start --hostname 127.0.0.1 --port ${WEB_PORT}`,
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      command: [
        `rm -rf "${apiDataDir}"`,
        'pnpm --filter @heavy-duty/api db:migrate',
        'pnpm --filter @heavy-duty/api db:seed',
        'pnpm --filter @heavy-duty/api exec tsx src/server.ts',
      ].join(' && '),
      url: `${API_BASE_URL}/api/health`,
      env: {
        NODE_ENV: 'test',
        PORT: String(API_PORT),
        DATABASE_PATH: apiDatabasePath,
        APP_ORIGIN: APP_BASE_URL,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    // Same path routing as the Caddyfile: /api/* and /mcp* to the API, the rest to the app.
    {
      command: 'node support/proxy.ts',
      url: `http://127.0.0.1:${APP_PORT}/api/health`,
      env: { PROXY_PORT: String(APP_PORT), WEB_PORT: String(WEB_PORT), API_PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
})
