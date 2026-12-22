import { useLayoutEffect, useRef } from 'react'

// Each step keeps the one before it: compact drops spacing and decoration, tight also drops the
// secondary lines. The CSS reads data-compact and data-tight on the screen (DESIGN.md 9.4).
const DENSITIES = [
  { compact: false, tight: false },
  { compact: true, tight: false },
  { compact: true, tight: true },
] as const

function applyDensity(screen: HTMLElement, density: (typeof DENSITIES)[number]) {
  screen.toggleAttribute('data-compact', density.compact)
  screen.toggleAttribute('data-tight', density.tight)
}

// Picks the first density at which the region fits its content, measured on the device, so the
// workout screen never scrolls. The attributes go straight to the DOM, before the paint, with no
// render of React; contentKey names what the region shows, so a new phase starts over.
export function useFitDensity(contentKey: string, enabled = true) {
  const screenRef = useRef<HTMLElement | null>(null)
  const regionRef = useRef<HTMLDivElement | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: contentKey only triggers a new measure.
  useLayoutEffect(() => {
    const screen = screenRef.current
    const region = regionRef.current
    if (!screen) return
    if (!enabled || !region) {
      applyDensity(screen, DENSITIES[0])
      return
    }
    const fitRegion = () => {
      for (const density of DENSITIES) {
        applyDensity(screen, density)
        if (region.scrollHeight <= region.clientHeight) return
      }
    }
    fitRegion()
    if (typeof ResizeObserver === 'undefined') return
    // The region changes with the screen; its first child grows when late content arrives.
    const observer = new ResizeObserver(fitRegion)
    observer.observe(region)
    if (region.firstElementChild) observer.observe(region.firstElementChild)
    return () => observer.disconnect()
  }, [contentKey, enabled])
  return { screenRef, regionRef }
}
