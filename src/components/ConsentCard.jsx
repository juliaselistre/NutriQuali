import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { useStore } from '../lib/store';
import { Field, FormModal, Tag } from './ui';
import { ageFrom, fmtDate, isoDate } from '../lib/format';
import { consentLink } from '../lib/online';
import { usePdf } from '../lib/usePdf';

function ConsentForm({ p, onClose }) {
  const { save, say } = useStore(), minor = ageFrom(p.birth_date) != null && ageFrom(p.birth_date) < 18;
  const [f, setF] = useState({ consent_at: p.consent_at || isoDate(), consent_how: p.consent_how || 'Assinatura eletrônica', consent_by: p.consent_by || (minor ? '' : p.full_name) }), set = k => ({ value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  return <FormModal title="Registrar aceite do termo" submit="Registrar" onClose={onClose} onSubmit={async () => {
    if (!f.consent_at || f.consent_at > isoDate()) return 'Confira a data do aceite.'; if (!f.consent_by.trim()) return 'Informe quem aceitou.';
    if (minor && f.consent_by.trim().toLowerCase() === p.full_name.toLowerCase()) return 'Paciente menor de idade: informe o nome do responsável legal.';
    await save('patients', { ...f, consent_by: f.consent_by.trim() }, p.id); say('Aceite registrado');
  }}><div className="form"><Field label="Data"><input type="date" max={isoDate()} {...set('consent_at')} /></Field><Field label="Como aceitou"><select {...set('consent_how')}>{['Assinatura eletrônica', 'Resposta no WhatsApp', 'E-mail', 'Papel assinado'].map(k => <option key={k}>{k}</option>)}</select></Field><Field label={minor ? 'Responsável legal' : 'Quem aceitou'} full><input {...set('consent_by')} /></Field></div><p className="hint">Guarde o comprovante, como o arquivo assinado ou a conversa. O CFN recomenda assinatura eletrônica avançada ou qualificada, como a do gov.br.</p></FormModal>;
}

export default function ConsentCard({ p }) {
  const { profile, save, say } = useStore(), [open, setOpen] = useState(false), [pdf, busy] = usePdf(), link = consentLink(p, profile);
  return <section className="card"><div className="card-head"><h2>Termo de consentimento</h2><Tag tone={p.consent_at ? 'good' : 'warn'}>{p.consent_at ? 'Aceito' : 'Pendente'}</Tag></div>
    <p className="hint">{p.consent_at ? `Aceito em ${fmtDate(p.consent_at)}${p.consent_by ? ` por ${p.consent_by}` : ''}${p.consent_how ? `. ${p.consent_how}` : ''}.` : 'Precisa do aceite antes do primeiro atendimento. Baixe o termo, envie ao paciente e registre a resposta.'}</p>
    <div className="acts"><button className="btn small ghost" disabled={busy} onClick={() => pdf('tclePdf', { patient: p }, 'termo-de-consentimento')}><FileDown size={16} />Termo em PDF</button>{!p.consent_at && link && <a className="btn small ghost" href={link} target="_blank" rel="noopener noreferrer">Enviar no WhatsApp</a>}<button className={`btn small${p.consent_at ? ' ghost' : ''}`} onClick={() => setOpen(true)}>{p.consent_at ? 'Corrigir' : 'Registrar aceite'}</button>{p.consent_at && <button className="btn small ghost" onClick={async () => { try { await save('patients', { consent_at: null, consent_how: null, consent_by: null }, p.id); say('Aceite retirado'); } catch { say('Não foi possível salvar'); } }}>Retirar aceite</button>}</div>{open && <ConsentForm p={p} onClose={() => setOpen(false)} />}</section>;
}
