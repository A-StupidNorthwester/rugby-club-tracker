// Passes the Supabase URL and publishable key to the browser code.
// They come from .env.local on your laptop and from Vercel's Environment Variables online.
// (The publishable key is meant to be public; Row Level Security protects the data.)
/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    SUPABASE_URL: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
  }
};
export default nextConfig;
