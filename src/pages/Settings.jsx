import { useState } from 'react';
import { Download, LogOut } from 'lucide-react';
import { useStore } from '../lib/store';
import { Avatar, Confirm, Field } from '../components/ui';
import { isDemo } from '../lib/db';
import { squarePhoto } from '../lib/photo';
import { safeLink } from '../lib/online';
import { isoDate, parseNum, toInput } from '../lib/format';

const F = [['full_name', 'Nome profissional'], ['crn', 'CRN'], ['crn_region', 'Região do CRN'], ['phone', 'Telefone'], ['email', 'E-mail'], ['meeting_url', 'Link fixo da videochamada'], ['session_price', 'Valor da consulta'], ['pix_key', 'Chave Pix']];
export default function Settings({ go, onSignOut, email }) {
  const { profile, saveProfile, say, data, db, load } = useStore(), [f, setF] = useState(() => Object.fromEntries(F.map(([k]) => [k, k === 'session_price' ? toInput(profile[k]) : profile[k] || '']))), [busy, setBusy] = useState(false), [wipe, setWipe] = useState(false);
  async function submit(e) { e.preventDefault(); const link = safeLink(f.meeting_url); if (link === null) return say('O link da videochamada não parece válido'); const price = f.session_price === '' ? null : parseNum(f.session_price); if (price != null && !(price > 0) || (f.session_price !== '' && price == null)) return say('Confira o valor da consulta'); setBusy(true); try { await saveProfile({ ...profile, ...f, meeting_url: link, session_price: price }); say('Dados salvos'); } catch (err) { console.error(err); say('Não foi possível salvar. Tente de novo.'); } setBusy(false); }
  async function photo(file) {
    if (!file) return;
    try { await saveProfile({ ...profile, photo: await squarePhoto(file) }); say('Foto atualizada'); }
    catch (e) { console.error(e); say(e.message === 'tipo' ? 'Use uma foto JPG, PNG ou WebP' : e.message === 'tamanho' ? 'A foto passa de 15 MB' : 'Não foi possível usar esta foto'); }
  }
  function backup() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exported_at: new Date().toISOString(), profile, ...data }, null, 1)], { type: 'application/json' })), a = Object.assign(document.createElement('a'), { href: url, download: `nutriquali-backup-${isoDate()}.json` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return <><div className="page-head"><h1>Ajustes</h1></div><div className="cols"><section className="card"><h2>Seus dados</h2><p className="hint">Nome, foto, CRN, telefone e e-mail saem nos PDFs. O link já entra em cada consulta nova, e o valor e a chave Pix, nas cobranças.</p><div className="photo"><Avatar name={profile.full_name || 'N'} photo={profile.photo} /><label className="btn small ghost">{profile.photo ? 'Trocar foto' : 'Colocar foto'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { photo(e.target.files[0]); e.target.value = ''; }} /></label>{profile.photo && <button className="btn small ghost" onClick={async () => { try { await saveProfile({ ...profile, photo: '' }); say('Foto removida'); } catch { say('Não foi possível remover'); } }}>Tirar</button>}</div><form className="stack" onSubmit={submit}><div className="form">{F.map(([k, l]) => <Field key={k} label={l} full={k === 'full_name' || k === 'email' || k === 'meeting_url'}>{k === 'crn_region' ? <select value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}><option value="">Escolha</option>{Array.from({ length: 11 }, (_, i) => <option key={i} value={i + 1}>CRN-{i + 1}</option>)}</select> : <input value={f[k]} inputMode={k === 'session_price' ? 'decimal' : undefined} onChange={e => setF({ ...f, [k]: e.target.value })} />}</Field>)}</div><button className="btn" disabled={busy}>Salvar dados</button></form></section>
    <section className="card"><h2>Cópia de segurança</h2><p>Baixa todos os registros em um arquivo. Ele contém dados de saúde: guarde em local protegido e não envie por mensagem. Os anexos de exames não entram na cópia.</p>{isDemo ? <p className="hint">Disponível na versão final.</p> : <button className="btn ghost" onClick={backup}><Download size={18} />Baixar cópia</button>}<h2 className="gap">Conta</h2>{isDemo ? <><p>Esta é a versão de teste. O que for digitado fica guardado só neste aparelho e pode se perder se o navegador for limpo. Os arquivos anexados aos exames não ficam guardados. Use apenas pacientes inventados.</p><button className="btn ghost" onClick={onSignOut}><LogOut size={18} />Ver a tela de login</button><button className="btn ghost danger-text" onClick={() => setWipe(true)}>Apagar tudo e recomeçar</button></> : <><p>{email}</p><button className="btn ghost" onClick={onSignOut}><LogOut size={18} />Sair da conta</button></>}</section></div>{wipe && <Confirm title="Apagar tudo?" text="Todos os pacientes e registros desta versão de teste saem deste aparelho e não dá para desfazer." action="Apagar tudo" onClose={() => setWipe(false)} onConfirm={async () => { await db.clear(); await load(); say('Tudo apagado'); go('inicio'); }} />}</>;
}
