import { describe, expect, it, vi } from 'vitest'
import { generateCommitment } from '../utils'

describe('generateCommitment', () => {
  it('draws exactly one fresh 32-byte salt per commitment', async () => {
    const randomBytes = vi.spyOn(crypto, 'getRandomValues')
    try {
      const first = await generateCommitment(true)
      expect(randomBytes).toHaveBeenCalledOnce()
      expect(randomBytes.mock.calls[0][0]).toBe(first.salt)
      expect(first.salt).toHaveLength(32)

      const second = await generateCommitment(true)
      expect(randomBytes).toHaveBeenCalledTimes(2)
      expect(randomBytes.mock.calls[1][0]).toBe(second.salt)
      expect(second.salt).toHaveLength(32)
      expect(second.salt).not.toBe(first.salt)
    } finally {
      randomBytes.mockRestore()
    }
  })
})
