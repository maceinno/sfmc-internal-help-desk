/**
 * One place that knows what a Clerk sign-in link looks like.
 *
 * A sign-in token ("ticket") signs the holder straight in as that user, with
 * no password and no emailed code. Clerk tokens are single-use: the first
 * click consumes it.
 *
 * Used by:
 *  - POST /api/users/sign-in-link — admin copies a link to hand over by
 *    Teams/phone when the person's email is not reaching them (added
 *    2026-11-30 after kpark@sfmc.com was rejected by SFMC's mail gateway).
 *  - POST /api/users/resend-invite — the same link, emailed.
 */

/** How long an admin-copied link stays valid. Short on purpose: it is a credential. */
export const COPIED_LINK_TTL_SECONDS = 60 * 60 * 24 // 24 hours

export function buildSignInUrl(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, '')}/sign-in?__clerk_ticket=${encodeURIComponent(token)}`
}

const HOST_RE = /^[a-z0-9.-]+(:\d+)?$/i

/**
 * The site the admin is actually using, so the link opens against the same
 * sign-in instance that minted the token (preview and live use different
 * sign-in instances; NEXT_PUBLIC_APP_URL points at the live site in both).
 * Falls back to `fallback` when the headers are missing or malformed.
 */
export function requestOrigin(headers: Headers, fallback: string): string {
  const rawHost = headers.get('x-forwarded-host') ?? headers.get('host') ?? ''
  const host = rawHost.split(',')[0].trim()
  if (!host || !HOST_RE.test(host)) return fallback
  const rawProto = (headers.get('x-forwarded-proto') ?? '').split(',')[0].trim()
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : isLocal ? 'http' : 'https'
  return `${proto}://${host}`
}
