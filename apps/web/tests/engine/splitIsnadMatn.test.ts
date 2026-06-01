/**
 * F10 — splitIsnadMatn tests (إسناد/متن separation). Port of the api.js:91
 * behavior. Node environment, pure function.
 */
import { describe, it, expect } from 'vitest'
import { splitIsnadMatn } from '../../src/engine'

describe('splitIsnadMatn', () => {
  it('returns empty for empty input', () => {
    expect(splitIsnadMatn('')).toEqual({ isnad: '', matn: '' })
  })

  it('splits at a متن marker (قال رسول الله)', () => {
    const full = 'حدثنا فلان عن علان عن صحابي قال رسول الله صلى الله عليه وسلم إنما الأعمال بالنيات'
    const { isnad, matn } = splitIsnadMatn(full)
    expect(isnad).toContain('حدثنا فلان')
    expect(matn.startsWith('قال رسول الله')).toBe(true)
  })

  it('picks the EARLIEST متن marker when several apply', () => {
    // contains «عن النبي» before «يقول»
    const full = 'حدثنا أ عن ب عن النبي صلى الله عليه وسلم يقول كذا وكذا وكذا وكذا'
    const { isnad, matn } = splitIsnadMatn(full)
    expect(isnad).toContain('حدثنا أ')
    expect(matn.startsWith('عن النبي')).toBe(true)
  })

  it('appends «قال:» to the isnad when it lacks a terminator', () => {
    const full = 'حدثنا أ عن ب عن جابر أن رسول الله نهى عن كذا وكذا وكذا'
    const { isnad } = splitIsnadMatn(full)
    expect(isnad.endsWith(':') || isnad.endsWith('قال') || isnad.endsWith('،')).toBe(true)
  })

  it('treats very short / unsplittable text as all-matn', () => {
    const { isnad, matn } = splitIsnadMatn('نص قصير')
    expect(isnad).toBe('')
    expect(matn).toBe('نص قصير')
  })
})
