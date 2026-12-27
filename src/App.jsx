import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CalendarDays, Calculator as CalcIcon, LayoutDashboard, Menu, Settings as Cog, Users, Wallet, Wheat } from 'lucide-react';
import { hasSupabaseConfig, supabase } from './lib/supabase';
import { isDemo } from './lib/db';
import { StoreProvider, useStore } from './lib/store';
import { guard } from './lib/guard';
import { Avatar, Confirm, Field } from './components/ui';
import { Pattern } from './components/Foods';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';
import Agenda from './pages/Agenda';
import Calculator from './pages/Calculator';
import Foods from './pages/Foods';
import Settings from './pages/Settings';
import Finance from './pages/Finance';
import Library from './pages/Library';
import More from './pages/More';
import { crnText } from './lib/format';

const NAV = [['inicio', 'Início', LayoutDashboard], ['pacientes', 'Pacientes', Users], ['agenda', 'Agenda', CalendarDays], ['financeiro', 'Financeiro', Wallet], ['modelos', 'Modelos', BookOpen], ['alimentos', 'Alimentos', Wheat], ['calculadora', 'Calculadora', CalcIcon], ['ajustes', 'Ajustes', Cog], ['mais', 'Mais', Menu]];
const MAIN = ['inicio', 'pacientes', 'agenda', 'financeiro', 'mais'];
const parse = () => { const [page, id, tab] = location.hash.startsWith('#/') ? location.hash.slice(2).split('/') : []; return { page: NAV.some(n => n[0] === page) ? page : 'inicio', id: id && id !== '-' ? id : null, tab: tab || null }; };

export const Brand = () => <span className="brand"><svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="20" cy="20" r="17" /><path d="M12 27c-1-10 5-15 16-15 0 10-5 16-14 14M12 28c3-5 6-8 11-11" /></svg>NutriQuali</span>;

function Shell({ email, onLogin }) {
  const { data, error, toast, load, profile } = useStore(), [r, setR] = useState(() => isDemo ? { page: 'inicio', id: null, tab: null } : parse());
  const [pending, setPending] = useState(null);
  const go = useCallback((page, id = null, tab = null) => {
    if (guard.dirty) { setPending([page, id, tab]); return; }
    if (isDemo) setR({ page, id, tab, n: Date.now() }); else { const h = `#/${[page, id || (tab ? '-' : null), tab].filter(Boolean).join('/')}`; if (location.hash === h) setR(parse()); else location.hash = h; }
  }, []);
  useEffect(() => { if (isDemo) return; 
    const h = e => {
      if (guard.dirty) { const n = parse(); history.replaceState(null, '', e.oldURL); setPending([n.page, n.id, n.tab]); return; }
      setR(parse());
    };
    addEventListener('hashchange', h); return () => removeEventListener('hashchange', h); }, []);
  useEffect(() => { scrollTo(0, 0); }, [r.page, r.id, r.tab?.startsWith('atender')]);
  const view = () => {
    if (error) return <section className="card empty"><b>Não carregou</b><p>{error}</p><button className="btn" onClick={load}>Tentar de novo</button></section>;
    if (!data) return <p className="loading" role="status">Carregando seus registros…</p>;
    if (r.page === 'pacientes' && r.id) return <PatientDetail id={r.id} tab={r.tab} go={go} />;
    const props = { go, startNew: r.tab === 'novo' };
    return { inicio: <Dashboard {...props} />, pacientes: <Patients {...props} />, agenda: <Agenda {...props} />, financeiro: <Finance {...props} />, modelos: <Library />, mais: <More go={go} />, alimentos: <Foods />, calculadora: <Calculator go={go} />, ajustes: <Settings go={go} email={email} onSignOut={onLogin || (() => supabase.auth.signOut())} /> }[r.page];
  };
  return <div className="shell"><aside><Brand /><nav aria-label="Principal">{NAV.map(([k, l, I]) => <button key={k} className={`${MAIN.includes(k) ? '' : 'side-only'}${k === 'mais' ? 'phone-only' : ''}`} data-on={k === 'mais' && !MAIN.includes(r.page) ? '' : undefined} aria-current={r.page === k ? 'page' : undefined} onClick={() => go(k)}><I size={21} /><span>{l}</span></button>)}</nav>{profile.full_name && <button className="who" onClick={() => go('ajustes')}><Avatar name={profile.full_name} photo={profile.photo} /><span><b>{profile.full_name}</b>{profile.crn && <small>{crnText(profile)}</small>}</span></button>}</aside>
    <main>{isDemo && <p className="demo">Versão de teste: salva só neste aparelho</p>}<div key={r.page} className="view">{view()}</div></main>
    {pending && <Confirm title="Sair sem salvar?" text="O que você preencheu nesta tela ainda não foi salvo." action="Sair sem salvar" onClose={() => setPending(null)} onConfirm={async () => { guard.dirty = false; go(...pending); }} />}
    <div className="toast-area" role="status" aria-live="polite">{toast && <div className="toast">{toast}</div>}</div></div>;
}

function Auth({ recovery, onDone }) {
  const [mode, setMode] = useState(recovery ? 'new' : 'login'), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => { if (isDemo || recovery) return; supabase.functions.invoke('criar-conta', { body: { action: 'status' } }).then(({ data }) => setOpen(Boolean(data?.open))).catch(() => {}); }, [recovery]);
  const swap = m => { setMode(m); setMsg(''); setPw(''); setPw2(''); };
  async function create() {
    if (pw.length < 10) return setMsg('Use pelo menos 10 caracteres.');
    if (pw !== pw2) return setMsg('As duas senhas estão diferentes.');
    const { data, error } = await supabase.functions.invoke('criar-conta', { body: { email, password: pw } });
    if (error || data?.error) return setMsg({ closed: 'O limite de contas já foi atingido.', email: 'Confira o e-mail.', password: 'Escolha uma senha mais forte, de 10 a 72 caracteres.', exists: 'Já existe uma conta com este e-mail. Volte e toque em Entrar.' }[data?.error] || 'Não foi possível criar a conta agora. Tente de novo em instantes.');
    const r = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: pw });
    if (r.error) { swap('login'); setMsg('Conta criada. Entre com seu e-mail e senha.'); }
  }
  async function submit(e) {
    e.preventDefault();
    if (isDemo) { if (mode === 'login') onDone(); else setMsg('Na versão real, o link chega por e-mail.'); return; }
    setBusy(true); setMsg('');
    try {
      if (mode === 'login') { const { error } = await supabase.auth.signInWithPassword({ email, password: pw }); if (error) setMsg(error.status === 400 ? 'E-mail ou senha não conferem.' : 'Não foi possível entrar agora. Tente de novo em instantes.'); }
      else if (mode === 'create') await create();
      else if (mode === 'forgot') { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); setMsg(error ? 'Não foi possível enviar agora. Tente de novo em alguns minutos.' : 'Se houver uma conta com este e-mail, o link chega em instantes.'); }
      else if (pw.length < 10) setMsg('Use pelo menos 10 caracteres.');
      else { const { error } = await supabase.auth.updateUser({ password: pw }); if (error) setMsg('Não foi possível trocar a senha. Peça um link novo.'); else onDone(); }
    } catch (err) { console.error(err); setMsg('Sem conexão com o servidor. Confira a internet.'); }
    setBusy(false);
  }
  return <div className="auth"><div className="auth-art"><Pattern /><Brand /><h1>Seus pacientes em um só lugar.</h1></div><form onSubmit={submit} noValidate={isDemo}><h2>{{ login: 'Entrar', create: 'Criar conta', forgot: 'Recuperar acesso', new: 'Criar nova senha' }[mode]}</h2>
    {mode !== 'new' && <Field label="E-mail"><input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></Field>}
    {mode !== 'forgot' && <Field label={mode === 'new' ? 'Nova senha' : 'Senha'}><input type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} /></Field>}
    {mode === 'create' && <><Field label="Repita a senha"><input type="password" required autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} /></Field><p className="hint">Use pelo menos 10 caracteres.</p></>}
    {isDemo && mode === 'login' && <p className="hint">Na versão de teste, é só tocar em Entrar.</p>}{msg && <p className="alert" role="alert">{msg}</p>}<button className="btn wide-btn" disabled={busy}>{busy ? 'Aguarde…' : { login: 'Entrar', create: 'Criar conta', forgot: 'Enviar link', new: 'Salvar senha' }[mode]}</button>
    {mode === 'login' && open && <button type="button" className="btn ghost wide-btn" onClick={() => swap('create')}>Criar conta</button>}
    {mode !== 'new' && <button type="button" className="inline" onClick={() => swap(mode === 'login' ? 'forgot' : 'login')}>{mode === 'login' ? 'Esqueci minha senha' : 'Voltar para o login'}</button>}</form></div>;
}

export default function App() {
  const [session, setSession] = useState(undefined), [recovery, setRecovery] = useState(false), [demoLogin, setDemoLogin] = useState(false);
  useEffect(() => {
    if (isDemo || !supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') setRecovery(true); setSession(s); });
    return () => subscription.unsubscribe();
  }, []);
  if (isDemo) return <StoreProvider ownerId="demo">{demoLogin ? <Auth onDone={() => setDemoLogin(false)} /> : <Shell onLogin={() => setDemoLogin(true)} />}</StoreProvider>;
  if (!hasSupabaseConfig) return <div className="auth"><div className="auth-art"><Pattern /><Brand /><h1>Falta conectar o banco de dados.</h1></div><form><p>Preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY, como explica o arquivo supabase/SETUP.md.</p></form></div>;
  if (session === undefined) return <p className="loading" role="status">Carregando…</p>;
  if (!session || recovery) return <Auth key={String(recovery)} recovery={recovery} onDone={() => setRecovery(false)} />;
  return <StoreProvider key={session.user.id} ownerId={session.user.id}><Shell email={session.user.email} /></StoreProvider>;
}
