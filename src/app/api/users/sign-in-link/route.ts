import { clerkClient } from '@clerk/nextjs/server'
import { getProfileId, resolveClerkId } from '@/lib/clerk/resolve-id'
import {
  COPIED_LINK_TTL_SECONDS,
  buildSignInUrl,
  requestOrigin,
} from '@/lib/clerk/sign-in-link'
import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

const PORTAL_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://help.sfmc.com'

/**
 * POST /api/users/sign-in-link
 *
 * Admin-only. Mints a single-use, 24-hour sign-in link for a user and
 * RETURNS it — nothing is emailed. For when a person's mailbox is rejecting
 * our mail (login codes and invites both bounce), so an admin can hand the
 * link over by Teams/phone instead.
 *
 * Body: { userId: string }   (profile id)
 * 200:  { url, expiresAt, name, email }
 *
 * Every mint is logged with the admin and the target, because the link signs
 * its holder in as that user.
 */
export async function POST(request: Request) {
  const callerId = await getProfileId()
  if (!callerId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const { data: caller } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', callerId)
    .single()

  if (caller?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let body: { userId?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const userId = body.userId?.trim()
  if (!userId) {
    return NextResponse.json({ error: 'userId is required.' }, { status: 400 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, email, is_active')
    .eq('id', userId)
    .maybeSingle()

  if (!profile) {
    return NextResponse.json({ error: 'No user found.' }, { status: 404 })
  }
  if (profile.is_active === false) {
    return NextResponse.json(
      { error: 'This user is deactivated. Reactivate them first.' },
      { status: 409 },
    )
  }

  try {
    const client = await clerkClient()
    const clerkId = await resolveClerkId(client, profile.id)
    const token = await client.signInTokens.createSignInToken({
      userId: clerkId,
      expiresInSeconds: COPIED_LINK_TTL_SECONDS,
    })
    const url = buildSignInUrl(requestOrigin(request.headers, PORTAL_URL), token.token)
    const expiresAt = new Date(Date.now() + COPIED_LINK_TTL_SECONDS * 1000).toISOString()

    console.info(
      `[sign-in-link] admin ${callerId} created a sign-in link for ${profile.id} (${profile.email}), expires ${expiresAt}`,
    )

    return NextResponse.json({
      url,
      expiresAt,
      name: profile.name,
      email: profile.email,
    })
  } catch (err) {
    console.error(`[sign-in-link] Failed to create a link for ${profile.id}:`, err)
    return NextResponse.json(
      { error: 'Could not create a sign-in link.' },
      { status: 502 },
    )
  }
}
