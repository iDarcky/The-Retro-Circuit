'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '../../lib/supabase/server'
import { revalidateSiteLists } from '../../lib/revalidate-console'

export async function purgeCache(path?: string) {
  const supabase = await createClient()

  // 1. Check Authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Unauthorized: User not signed in')
  }

  // 2. Check Authorization (Admin Role)
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'admin') {
    throw new Error('Forbidden: Insufficient privileges')
  }

  // 3. Perform Action
  console.log(`[Cache] Purging: ${path || 'Primary public routes'}`);
  if (path) {
    revalidatePath(path)
  } else {
    // The admin's "Refresh site" button. Saves only refresh the edited console's own
    // pages, so this brings the homepage, lists, brand pages, Best, filters, every VS
    // page, search and the sitemap up to date after a batch of edits.
    revalidateSiteLists()
  }
}
