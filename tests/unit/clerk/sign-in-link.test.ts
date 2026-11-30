import { describe, expect, it } from 'vitest'
import { buildSignInUrl, requestOrigin } from '@/lib/clerk/sign-in-link'

const FALLBACK = 'https://support.sfmc.com'

describe('buildSignInUrl', () => {
  it('builds the ticket URL and strips trailing slashes', () => {
    expect(buildSignInUrl('https://support.sfmc.com/', 'abc.def')).toBe(
      'https://support.sfmc.com/sign-in?__clerk_ticket=abc.def',
    )
  })
})

describe('requestOrigin', () => {
  it('uses the forwarded host and proto the admin is on', () => {
    const h = new Headers({ 'x-forwarded-host': 'preview.example.app', 'x-forwarded-proto': 'https' })
    expect(requestOrigin(h, FALLBACK)).toBe('https://preview.example.app')
  })

  it('takes the first value of a comma-separated forwarded header', () => {
    const h = new Headers({ 'x-forwarded-host': 'a.example.com, b.example.com', 'x-forwarded-proto': 'https,http' })
    expect(requestOrigin(h, FALLBACK)).toBe('https://a.example.com')
  })

  it('defaults to http for localhost', () => {
    expect(requestOrigin(new Headers({ host: '127.0.0.1:3100' }), FALLBACK)).toBe('http://127.0.0.1:3100')
  })

  it('falls back when the host is missing or malformed', () => {
    expect(requestOrigin(new Headers(), FALLBACK)).toBe(FALLBACK)
    expect(requestOrigin(new Headers({ host: 'evil.com/path?x' }), FALLBACK)).toBe(FALLBACK)
  })
})
