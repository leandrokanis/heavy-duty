// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readPublicPngSize } from '@/test/png'
import { metadata, viewport } from './layout'

// The light and the dark value of --color-background in globals.css.
function pageBackground(): { light: string; dark: string } {
  const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8')
  const [, light = '', dark = ''] =
    /--color-background:\s*light-dark\((#[0-9a-f]+),\s*(#[0-9a-f]+)\)/.exec(css) ?? []
  return { light, dark }
}

describe('Given the root layout metadata', () => {
  describe('When the iPhone reads the icons and the web app settings', () => {
    it('Then should declare a 180 x 180 PNG apple-touch-icon and keep the full screen launch', () => {
      const apple = (metadata.icons as { apple?: string } | undefined)?.apple ?? ''

      expect({
        apple,
        size: readPublicPngSize(apple),
        capable: (metadata.appleWebApp as { capable?: boolean } | undefined)?.capable,
      }).toEqual({
        apple: '/icons/apple-touch-icon.png',
        size: { isPng: true, width: 180, height: 180 },
        capable: true,
      })
    })
  })

  describe('When the iPhone paints the band of the status bar', () => {
    it('Then the theme color should be the page background, light and dark', () => {
      const { light, dark } = pageBackground()

      expect(viewport.themeColor).toEqual([
        { media: '(prefers-color-scheme: light)', color: light },
        { media: '(prefers-color-scheme: dark)', color: dark },
      ])
    })
  })
})
