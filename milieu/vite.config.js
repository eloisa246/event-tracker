import {defineConfig} from 'vite';

// Only the Supabase project URL and the public (anon/publishable) key reach the browser.
// These are designed to be public; row-level security protects the data. Never expose a service-role key.
const env=process.env;
const url=env.VITE_SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL||env.SUPABASE_URL||'';
const key=env.VITE_SUPABASE_ANON_KEY||env.NEXT_PUBLIC_SUPABASE_ANON_KEY||env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||env.SUPABASE_ANON_KEY||'';

export default defineConfig({
  define:{__SB_URL__:JSON.stringify(url),__SB_KEY__:JSON.stringify(key)}
});
