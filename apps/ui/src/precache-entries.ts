import { randomUUID } from 'node:crypto'

// One revision per build: the workout page, the body map, the period and the history are client-rendered shells that
// change with each build, and without them in the precache the app cannot open in a gym without signal (FR-014).
// API responses stay out.
const revision = randomUUID()

export const precacheEntries: { url: string; revision: string }[] = [
  { url: '/~offline', revision },
  { url: '/', revision },
  { url: '/mapa', revision },
  { url: '/periodo', revision },
  { url: '/historico', revision },
]
