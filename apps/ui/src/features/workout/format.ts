const GRAMS_PER_KG = 1000
const SECONDS_PER_MINUTE = 60

// Integer arithmetic keeps 42500 g as "42,5" without floating point drift.
export function formatLoadKg(loadG: number): string {
  const kg = Math.trunc(loadG / GRAMS_PER_KG)
  const grams = loadG % GRAMS_PER_KG
  if (grams === 0) return String(kg)
  const fraction = String(grams).padStart(3, '0').replace(/0+$/, '')
  return `${kg},${fraction}`
}

// The total load of an exercise: "1.200" or "127,5", grouped by thousands as in pt-BR.
export function formatVolumeKg(volumeG: number): string {
  const [kg = '0', fraction] = formatLoadKg(volumeG).split(',')
  const grouped = kg.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return fraction === undefined ? grouped : `${grouped},${fraction}`
}

export function formatDurationMinutes(seconds: number): string {
  return `${Math.max(1, Math.round(seconds / SECONDS_PER_MINUTE))} min`
}

export function formatRestClock(seconds: number): string {
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE)
  return `${minutes}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, '0')}`
}

// The short form of a set on the screen: "42,5 kg · 10 rep" or "0 kg · 45 s".
export function formatSetShort(set: { loadG: number; reps?: number; seconds?: number }): string {
  const measure = set.reps === undefined ? `${set.seconds} s` : `${set.reps} rep`
  return `${formatLoadKg(set.loadG)} kg · ${measure}`
}

const MS_PER_SECOND = 1000
const SECONDS_PER_HOUR = 3600

// The total time of the workout: "9:05", and "1:02:03" from one hour on.
export function formatElapsedClock(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / MS_PER_SECOND))
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR)
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE)
  const seconds = String(totalSeconds % SECONDS_PER_MINUTE).padStart(2, '0')
  if (hours === 0) return `${minutes}:${seconds}`
  return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
}

// A value in tenths as pt-BR text: 70 is "7" and 95 is "9,5".
export function formatTenths(tenths: number): string {
  const whole = Math.trunc(tenths / 10)
  const tenth = tenths % 10
  return tenth === 0 ? String(whole) : `${whole},${tenth}`
}

// The target RPE in tenths: "RPE 7" or "RPE 9,5" (ADR-043).
export function formatRpe(rpeTenths: number): string {
  return `RPE ${formatTenths(rpeTenths)}`
}

// The target RPE beside the RPE wheel: "alvo 8" (DC-14).
export function formatTargetRpe(rpeTenths: number): string {
  return `alvo ${formatTenths(rpeTenths)}`
}

// The range of the one rep max in permille over the one rep max: "75–80% de 140 kg", or
// "80% de 140 kg" for a single value.
export function formatOneRepMaxRange(
  minPermille: number,
  maxPermille: number,
  oneRepMaxG: number,
): string {
  const range =
    minPermille === maxPermille
      ? formatTenths(minPermille)
      : `${formatTenths(minPermille)}–${formatTenths(maxPermille)}`
  return `${range}% de ${formatOneRepMaxKg(oneRepMaxG)} kg`
}

export function formatEstimatedOneRepMax(oneRepMaxG: number): string {
  return `1RM estimado ${formatOneRepMaxKg(oneRepMaxG)} kg`
}

// The estimate is in grams; the screen reads it to the nearest 100 g, as "123,3".
function formatOneRepMaxKg(oneRepMaxG: number): string {
  return formatLoadKg(Math.round(oneRepMaxG / 100) * 100)
}
