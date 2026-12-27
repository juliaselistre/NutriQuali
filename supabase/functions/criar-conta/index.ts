// Primeiro acesso pela tela de login. Sem sessão por definição; o limite de 2 contas é garantido no banco.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGIN = 'https://juliaselistre.github.io';
const headers = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
const reply = (body: unknown) => new Response(JSON.stringify(body), { headers });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return new Response('{}', { status: 405, headers });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: slots, error: slotError } = await admin.rpc('nutri_open_slots');
    if (slotError) throw slotError;
    const body = await req.json().catch(() => ({}));
    if (body.action === 'status') return reply({ open: slots > 0 });
    if (slots < 1) return reply({ error: 'closed' });
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return reply({ error: 'email' });
    if (password.length < 10 || password.length > 72) return reply({ error: 'password' });
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) {
      console.error(error.code, error.status);
      return reply({ error: error.code === 'email_exists' ? 'exists' : error.code === 'weak_password' ? 'password' : 'failed' });
    }
    return reply({ ok: true });
  } catch (e) {
    console.error(e instanceof Error ? e.message : 'erro');
    return reply({ error: 'failed' });
  }
});
