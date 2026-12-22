import { describe, expect, it } from 'vitest'
import { createId } from '../../db/id.js'
import { createTestDatabase } from '../../test/database.js'
import { insertCredential, listCredentialDescriptors } from './credential.repository.js'

// Passkey n was created n minutes after midnight, so the last one is the most recent.
function givenPasskeys(count: number) {
  const db = createTestDatabase()
  for (let n = 1; n <= count; n += 1) {
    insertCredential(db, {
      id: createId(),
      credentialId: `credential-${n}`,
      publicKey: Buffer.from([n]),
      counter: 0,
      transports: null,
      createdAt: new Date(Date.UTC(2026, 11, 22, 0, n)).toISOString(),
      lastUsedAt: null,
    })
  }
  return db
}

describe('Given 65 passkeys', () => {
  describe('When the descriptors to exclude from a new enrollment are listed', () => {
    it('Then the list has the 64 most recent passkeys and leaves out the oldest', () => {
      const ids = listCredentialDescriptors(givenPasskeys(65)).map(
        ({ credentialId }) => credentialId,
      )

      expect({ count: ids.length, oldest: ids.includes('credential-1') }).toEqual({
        count: 64,
        oldest: false,
      })
    })
  })
})

describe('Given 2 passkeys', () => {
  describe('When the descriptors to exclude from a new enrollment are listed', () => {
    it('Then the list has both passkeys', () => {
      const ids = listCredentialDescriptors(givenPasskeys(2)).map(
        ({ credentialId }) => credentialId,
      )

      expect(ids.sort()).toEqual(['credential-1', 'credential-2'])
    })
  })
})
