import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFitDensity } from './use-fit-density'

type ContentHeights = { regular: number; compact: number; tight: number }

const REGION_HEIGHT_PX = 647

// jsdom has no layout: the content height follows the density written on the screen.
function stubLayout(heights: ContentHeights) {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(REGION_HEIGHT_PX)
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
    const main = this.closest('main')
    if (main?.hasAttribute('data-tight')) return heights.tight
    if (main?.hasAttribute('data-compact')) return heights.compact
    return heights.regular
  })
}

// The finished workout has no region: its summary scrolls.
function Screen({ contentKey, finished = false }: { contentKey: string; finished?: boolean }) {
  const { screenRef, regionRef } = useFitDensity(contentKey, !finished)
  return <main ref={screenRef}>{finished ? null : <div ref={regionRef}>{contentKey}</div>}</main>
}

function densityOf(): string {
  const main = screen.getByRole('main')
  if (main.hasAttribute('data-tight')) return 'tight'
  return main.hasAttribute('data-compact') ? 'compact' : 'regular'
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Given the region of the workout screen between the top and "Próximo"', () => {
  describe('When the content fits the region as it is', () => {
    it('Then the screen should stay regular', () => {
      stubLayout({ regular: 600, compact: 500, tight: 400 })

      render(<Screen contentKey="set-1" />)

      expect(densityOf()).toBe('regular')
    })
  })

  describe('When the content fits only without the decoration', () => {
    it('Then the screen should turn compact', () => {
      stubLayout({ regular: 760, compact: 640, tight: 560 })

      render(<Screen contentKey="set-1" />)

      expect(densityOf()).toBe('compact')
    })
  })

  describe('When the content fits only without the secondary lines', () => {
    it('Then the screen should turn tight', () => {
      stubLayout({ regular: 900, compact: 700, tight: 600 })

      render(<Screen contentKey="set-1" />)

      expect(densityOf()).toBe('tight')
    })
  })

  describe('When the next phase fits the region as it is', () => {
    it('Then the screen should go back to regular', () => {
      const heights = { regular: 900, compact: 700, tight: 600 }
      stubLayout(heights)
      const { rerender } = render(<Screen contentKey="set-1" />)
      Object.assign(heights, { regular: 500, compact: 450, tight: 400 })

      rerender(<Screen contentKey="rest-1" />)

      expect(densityOf()).toBe('regular')
    })
  })

  describe('When the workout finishes after a tight phase', () => {
    it('Then the finished screen should be regular', () => {
      stubLayout({ regular: 900, compact: 700, tight: 600 })
      const { rerender } = render(<Screen contentKey="set-4" />)

      rerender(<Screen contentKey="finished" finished />)

      expect(densityOf()).toBe('regular')
    })
  })
})
