import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** True when online play is configured. The app degrades to local-only if not. */
export const isOnlineConfigured = Boolean(url && key)

// A single shared client. Writes are guarded by SECURITY DEFINER RPCs + RLS,
// so the publishable key is safe in the browser.
export const supabase =
  isOnlineConfigured && url && key
    ? createClient(url, key, { realtime: { params: { eventsPerSecond: 5 } } })
    : null
