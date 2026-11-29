import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WindowBadgeList } from './window-badge-list'
import type { WindowBadge } from './window-badges'

function badge(state: WindowBadge['state'], name = 'peito'): WindowBadge {
  return { slug: name, name, state, atMs: Date.parse('2026-11-26T23:00:00.000Z') }
}

function renderBadges(badges: WindowBadge[]) {
  render(
    <button type="button">
      <WindowBadgeList badges={badges} />
    </button>,
  )
}

describe('Given an open, a resting and a cooling badge (D109)', () => {
  describe('When they are rendered', () => {
    it('Then each should read as the group and its state, with no time', () => {
      renderBadges([
        badge('open', 'costas'),
        badge('resting', 'peito'),
        badge('cooling', 'quadríceps'),
      ])

      expect(
        within(screen.getByRole('list'))
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(['Costas, em janela', 'Peito, descansando', 'Quadríceps, esfriando'])
    })

    it('Then each should show only the group name beside an icon of its own state', () => {
      renderBadges([
        badge('open', 'costas'),
        badge('resting', 'peito'),
        badge('cooling', 'quadríceps'),
      ])

      expect(
        screen.getAllByRole('listitem').map((item) => ({
          icon: item.querySelector('svg[aria-hidden="true"]')?.getAttribute('data-window-icon'),
          visible: item.querySelector(':scope > span:not(.sr-only)')?.textContent,
        })),
      ).toEqual([
        { icon: 'open', visible: 'Costas' },
        { icon: 'resting', visible: 'Peito' },
        { icon: 'cooling', visible: 'Quadríceps' },
      ])
    })

    it('Then the button around should be named by the group and its state', () => {
      renderBadges([badge('open')])

      expect(screen.getByRole('button', { name: 'Peito, em janela' })).toBeInTheDocument()
    })

    it('Then no badge should show a level seal or a level bar (D61 revised)', () => {
      renderBadges([badge('open'), badge('cooling', 'quadríceps')])

      expect(
        screen
          .getAllByRole('listitem')
          .flatMap((item) => [...item.querySelectorAll('[data-tier], [data-level-bar]')]),
      ).toEqual([])
    })
  })

  describe('When there are no badges', () => {
    it('Then should render nothing', () => {
      renderBadges([])

      expect(screen.queryByRole('list')).not.toBeInTheDocument()
    })
  })
})
