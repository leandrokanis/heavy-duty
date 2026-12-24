import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WindowStateIcon } from './window-state-icon'

function iconOf(state: 'open' | 'resting' | 'cooling') {
  const { container } = render(<WindowStateIcon state={state} />)
  const svg = container.querySelector('svg')
  const classes = svg?.getAttribute('class') ?? ''
  return {
    shape: classes.match(/lucide-(sun|hourglass|snowflake)\b/)?.[1],
    colour: classes.match(/text-\(--color-window-[a-z]+\)/)?.[0],
    hidden: svg?.getAttribute('aria-hidden'),
  }
}

describe('Given the three states of the window', () => {
  describe('When the icon of each state is drawn', () => {
    it('Then each should have a shape and a colour of its own, hidden from the screen reader', () => {
      expect([iconOf('open'), iconOf('resting'), iconOf('cooling')]).toEqual([
        { shape: 'sun', colour: 'text-(--color-window-open)', hidden: 'true' },
        { shape: 'hourglass', colour: 'text-(--color-window-rest)', hidden: 'true' },
        { shape: 'snowflake', colour: 'text-(--color-window-cooling)', hidden: 'true' },
      ])
    })
  })
})
