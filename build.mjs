// Makes config.js (the Supabase URL + publishable key the browser needs) and
// copies the site into dist/ for Vercel.
// On your laptop it reads .env.local; on Vercel it reads the Environment Variables.
// Run it with:  node build.mjs
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';

const env = { ...process.env };
if (existsSync('.env.local')) {
  for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const url = env.SUPABASE_URL || '', key = env.SUPABASE_PUBLISHABLE_KEY || '';
if (!url || !key) console.warn('SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is missing: the app will save in the browser only.');

writeFileSync('config.js', `window.SUPABASE_CONFIG = ${JSON.stringify({ url, key })};\n`);
mkdirSync('dist', { recursive: true });
for (const f of ['index.html', 'styles.css', 'app.js', 'config.js']) copyFileSync(f, 'dist/' + f);
console.log('Built dist/ ' + (url ? 'connected to ' + url : '(no Supabase)'));
