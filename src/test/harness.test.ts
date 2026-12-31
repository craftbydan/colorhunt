import { userEvent } from '@testing-library/user-event'
import Dexie, { type EntityTable } from 'dexie'
import { describe, expect, it } from 'vitest'

interface HarnessRow {
  id: string
  value: string
}

describe('test harness', () => {
  it('round-trips a row in fake IndexedDB via Dexie', async () => {
    const db = new Dexie('harness-test') as Dexie & {
      items: EntityTable<HarnessRow, 'id'>
    }
    db.version(1).stores({ items: 'id' })

    try {
      await db.items.put({ id: 'row-1', value: 'ok' })
      const stored = await db.items.get('row-1')
      expect(stored).toEqual({ id: 'row-1', value: 'ok' })
    } finally {
      await db.delete()
    }
  })

  it('provides userEvent and jest-dom matchers', () => {
    const user = userEvent.setup()
    expect(user).toBeDefined()
    expect(document.body).toBeInTheDocument()
  })
})
