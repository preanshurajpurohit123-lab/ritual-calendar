'use client';

import { createBrowserClient } from '@supabase/ssr';

// #3: In dev, Next.js HMR re-executes modules but the module-level `client`
// variable would survive, causing the singleton to hold a stale closure over
// old env values or hot-reloaded code. Storing on globalThis lets us safely
// reuse the same instance across HMR cycles without leaking connections.
function getOrCreateClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    console.warn(
      '[Ritual] Supabase env vars are missing. Copy .env.local.example to .env.local and restart the dev server.'
    );
  }

  // Use a globalThis key so the singleton survives HMR re-evaluation
  const key = '__ritual_supabase_client__';
  if (!globalThis[key]) {
    globalThis[key] = createBrowserClient(url, anonKey);
  }
  return globalThis[key];
}

export function getSupabaseClient() {
  return getOrCreateClient();
}
