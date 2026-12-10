// Keeps the Supabase database awake until grading (free projects pause after 7 days with no activity).
// Vercel calls this page once a day (see "crons" in vercel.json). It runs one small database read.
// With no one signed in, Row Level Security returns zero rows, so no one's data is exposed.
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export async function GET() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return Response.json({ ok: false, reason: 'Supabase keys are not set' }, { status: 500 });
  const { error } = await createClient(url, key).from('tracker_data').select('user_id').limit(1);
  return Response.json({ ok: !error, error: error?.message, at: new Date().toISOString() }, { status: error ? 500 : 200 });
}
