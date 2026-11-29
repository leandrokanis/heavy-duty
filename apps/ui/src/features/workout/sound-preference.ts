import { useState } from 'react'

// One switch for every sound of the workout: timer, rest and game (D111).
export const SOUND_KEY = 'heavy-duty:sound'
// The switch of the game sound before D111; its choice moves to SOUND_KEY on the first read.
const OLD_GAME_SOUND_KEY = 'heavy-duty:game-sound'

// The athlete who silenced either sound does not expect to hear a new one, so off wins.
function migrateGameSound(): void {
  const game = localStorage.getItem(OLD_GAME_SOUND_KEY)
  if (game === null) return
  const soundOn = localStorage.getItem(SOUND_KEY) !== 'off' && game !== 'off'
  localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off')
  localStorage.removeItem(OLD_GAME_SOUND_KEY)
}

// A device preference, not domain data: it stays in localStorage, outside the queue. A storage
// that is blocked or full leaves the sound on and the screen working.
export function readSoundOn(): boolean {
  try {
    migrateGameSound()
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

export function writeSoundOn(soundOn: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off')
  } catch {
    // The choice then lasts only until the screen closes.
  }
}

export function useSoundPreference(): [boolean, (soundOn: boolean) => void] {
  const [soundOn, setSoundOn] = useState(readSoundOn)
  return [
    soundOn,
    (next) => {
      writeSoundOn(next)
      setSoundOn(next)
    },
  ]
}
