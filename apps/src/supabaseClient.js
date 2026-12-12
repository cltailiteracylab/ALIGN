
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.NEXT_PUBLIC_SUPABASE_URL
const supabasePublishableKey = import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

const hasRealUrl =
  typeof supabaseUrl === 'string' &&
  /^https:\/\/[^/]+\.supabase\.co\/?$/.test(supabaseUrl) &&
  !supabaseUrl.includes('YOUR_PROJECT_REF')

const hasRealKey =
  typeof supabasePublishableKey === 'string' &&
  supabasePublishableKey.length > 20 &&
  !supabasePublishableKey.includes('YOUR_SUPABASE_PUBLISHABLE_KEY')

export const isSupabaseConfigured = Boolean(hasRealUrl && hasRealKey)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null
