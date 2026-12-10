import { createClient } from '@supabase/supabase-js';

// The URL and publishable key come from .env.local (your laptop) or
// Vercel's Environment Variables (live site). See next.config.mjs.
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

// null = no keys set: the app still works, saving in this browser only.
export const supabase = url && key ? createClient(url, key) : null;
