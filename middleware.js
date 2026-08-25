import { NextResponse } from 'next/server';
import { createSupabaseMiddlewareClient } from '@/lib/supabaseServer';

export async function middleware(request) {
  // Dev bypass — skip auth entirely during local development
  if (process.env.NEXT_PUBLIC_DEV_BYPASS === 'true') {
    return NextResponse.next();
  }

  // If env vars aren't configured yet, don't block the app — let the
  // client-side warning in supabaseClient.js handle it instead.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next();
  }

  const { supabase, response } = createSupabaseMiddlewareClient(request);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname === '/login' || pathname.startsWith('/auth');

  if (!user && !isAuthRoute) {
    const redirectUrl = new URL('/login', request.url);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && pathname === '/login') {
    const redirectUrl = new URL('/calendar', request.url);
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  // Exclude all static assets (images, videos, fonts, etc.) from middleware
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|ico)|auth/callback).*)',
  ],
};
