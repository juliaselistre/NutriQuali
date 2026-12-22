import { Food } from '../components/Foods';
import { useState } from 'react';
import { Download, LogOut } from 'lucide-react';
import { useStore } from '../lib/store';
import { Field } from '../components/ui';
import { isDemo } from '../lib/db';
import { isoDate } from '../lib/format';

const F = [['full_name', 'Nome profissional'], ['crn', 'CRN'], ['phone', 'Telefone'], ['email', 'E-mail'], ['address', 'Endereço do consultório']];
export default function Settings({ onSignOut, email }) {
  const { profile, saveProfile, say, data } = useStore(), [f, setF] = useState(() => Object.fromEntries(F.map(([k]) => [k, profile[k] || '']))), [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); try { await saveProfile(f); say('Dados salvos'); } catch (err) { console.error(err); say('Não foi possível salvar. Tente de novo.'); } setBusy(false); }
  function backup() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), profile, ...data }, null, 1)], { type: 'application/json' })), a = Object.assign(document.createElement('a'), { href: url, download: `nutriquali-backup-${isoDate()}.json` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return <><div className="page-head"><Food name="ramo" size={54} /><h1>Ajustes</h1></div><div className="cols"><section className="card"><h2>Dados que saem nos PDFs</h2><form className="stack" onSubmit={submit}><div className="form">{F.map(([k, l]) => <Field key={k} label={l} full={k === 'full_name' || k === 'address'}><input value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></Field>)}</div><button className="btn" disabled={busy}>Salvar dados</button></form></section>
    <section className="card"><h2>Cópia de segurança</h2><p>Baixa todos os registros em um arquivo. Ele contém dados de saúde: guarde em local protegido e não envie por mensagem. Os anexos de exames não entram na cópia.</p>{isDemo ? <p className="hint">Indisponível na demonstração.</p> : <button className="btn ghost" onClick={backup}><Download size={18} />Baixar cópia</button>}<h2 className="gap">Conta</h2>{isDemo ? <><p>Esta é a demonstração. Os pacientes são fictícios e nada fica salvo ao fechar.</p><button className="btn ghost" onClick={onSignOut}><LogOut size={18} />Ver a tela de login</button></> : <><p>{email}</p><button className="btn ghost" onClick={onSignOut}><LogOut size={18} />Sair da conta</button></>}</section></div></>;
}
