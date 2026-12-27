import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore, ofPatient } from '../lib/store';
import { Confirm, Empty, Field, FormModal, NumInput, Tag } from './ui';
import { addMonths, brl, METHODS, packageUse, split, statusOf } from '../lib/money';
import { chargeLink } from '../lib/online';
import { fmtDate, isoDate, parseNum, toInput } from '../lib/format';

export function PaymentForm({ payment: e, patientId, onClose }) {
  const { data, save, say, profile } = useStore(), done = useState(() => new Set())[0];
  const [f, setF] = useState({ patient_id: e?.patient_id || patientId || '', description: e?.description || 'Consulta', amount: toInput(e?.amount ?? profile.session_price), due_date: e?.due_date || isoDate(), method: e?.method || 'Pix', n: '1', sessions: toInput(e?.sessions), paid: Boolean(e?.paid_at), paid_at: e?.paid_at || isoDate() });
  const set = k => ({ value: f[k], onChange: x => setF({ ...f, [k]: x.target.value }) }), n = Number(f.n), value = parseNum(f.amount), parts = value > 0 ? split(value, n) : [];
  async function submit() {
    const s = f.sessions === '' ? null : parseNum(f.sessions);
    if (!f.patient_id) return 'Escolha o paciente.'; if (!f.description.trim()) return 'Descreva a cobrança.'; if (!(value > 0)) return 'Informe o valor.'; if (!f.due_date) return 'Informe o vencimento.';
    if (s != null && !(Number.isInteger(s) && s > 0 && s <= 100)) return 'O número de consultas do pacote precisa ser inteiro.'; if (f.paid && (!f.paid_at || f.paid_at > isoDate())) return 'Confira a data do pagamento.';
    const base = { patient_id: f.patient_id, description: f.description.trim(), method: f.method };
    if (e) { await save('payments', { ...base, amount: value, due_date: f.due_date, sessions: s, paid_at: f.paid ? f.paid_at : null }, e.id); say('Cobrança atualizada'); return; }
    // se a internet cair no meio, a nova tentativa cria só as parcelas que faltaram
    for (let i = 0; i < n; i++) if (!done.has(i)) { await save('payments', { ...base, description: n > 1 ? `${base.description} (${i + 1} de ${n})` : base.description, amount: parts[i], due_date: addMonths(f.due_date, i), sessions: i ? null : s, issued_at: isoDate(), paid_at: f.paid && i === 0 ? f.paid_at : null }); done.add(i); }
    say(n > 1 ? `${n} parcelas criadas` : 'Cobrança criada');
  }
  return <FormModal title={e ? 'Editar cobrança' : 'Nova cobrança'} onClose={onClose} onSubmit={submit}><div className="form">
    {!patientId && !e && <Field label="Paciente" full hint={data.patients.length ? null : 'Cadastre um paciente primeiro.'}><select {...set('patient_id')}><option value="">Escolha</option>{[...data.patients].sort((a, b) => a.full_name.localeCompare(b.full_name)).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>}
    <Field label="Descrição" full><input {...set('description')} placeholder="Consulta, retorno, pacote…" /></Field><Field label={e || n === 1 ? 'Valor' : 'Valor total'} hint={!e && n > 1 && parts.length ? `${n} parcelas de ${parts[0] === parts[n - 1] ? '' : 'cerca de '}${brl(parts[0])}` : null}><NumInput unit="R$" {...set('amount')} /></Field>
    <Field label={!e && n > 1 ? 'Primeiro vencimento' : 'Vencimento'}><input type="date" {...set('due_date')} /></Field><Field label="Forma"><select {...set('method')}>{METHODS.map(m => <option key={m}>{m}</option>)}</select></Field>
    {!e && <Field label="Parcelas"><select {...set('n')}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i ? `${i + 1} vezes` : 'À vista'}</option>)}</select></Field>}
    <Field label="Consultas no pacote" hint="Só se for pacote. O sistema conta as usadas."><NumInput {...set('sessions')} /></Field>
    <label className="check full"><input type="checkbox" checked={f.paid} onChange={x => setF({ ...f, paid: x.target.checked })} />{!e && n > 1 ? 'A primeira parcela já foi paga' : 'Já foi pago'}</label>{f.paid && <Field label="Pago em"><input type="date" max={isoDate()} {...set('paid_at')} /></Field>}</div></FormModal>;
}

export function PaymentList({ list, showName = true }) {
  const { data, save, remove, say, profile } = useStore(), [edit, setEdit] = useState(null), [del, setDel] = useState(null);
  const pay = async (x, paid) => { try { await save('payments', { paid_at: paid ? isoDate() : null }, x.id); say(paid ? 'Pagamento registrado' : 'Marcado como não pago'); } catch (e) { console.error(e); say('Não foi possível salvar'); } };
  return <><ul className="list pays">{list.map(x => { const p = data.patients.find(q => q.id === x.patient_id), s = statusOf(x), wa = s !== 'paid' && p && chargeLink(x, p, profile); return <li key={x.id}><span className="grow"><b>{showName ? p?.full_name : x.description}</b><small>{showName ? `${x.description} · ` : ''}{s === 'paid' ? `pago em ${fmtDate(x.paid_at)}` : `${s === 'late' ? 'venceu' : 'vence'} em ${fmtDate(x.due_date)}`}</small></span><span className="amount"><b>{brl(x.amount)}</b><Tag tone={{ paid: 'good', late: 'bad', open: 'neutral' }[s]}>{{ paid: 'Pago', late: 'Atrasado', open: 'A receber' }[s]}</Tag></span>
    <span className="acts">{s === 'paid' ? <button className="btn small ghost" onClick={() => pay(x, false)}>Desfazer</button> : <button className="btn small" onClick={() => pay(x, true)}>Recebi</button>}{wa && <a className="btn small ghost" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}<span className="grow" /><button className="icon-btn" aria-label="Editar cobrança" onClick={() => setEdit(x)}><Pencil size={17} /></button><button className="icon-btn" aria-label="Excluir cobrança" onClick={() => setDel(x)}><Trash2 size={17} /></button></span></li>; })}</ul>
    {edit && <PaymentForm payment={edit} onClose={() => setEdit(null)} />}{del && <Confirm title="Excluir esta cobrança?" text={`${del.description}, ${brl(del.amount)}. Não dá para desfazer.`} action="Excluir cobrança" onClose={() => setDel(null)} onConfirm={async () => { await remove('payments', del.id); say('Cobrança excluída'); }} />}</>;
}

export function PatientPayments({ p }) {
  const { data } = useStore(), [add, setAdd] = useState(false), [all, setAll] = useState(false), list = ofPatient(data.payments, p.id).sort((a, b) => b.due_date.localeCompare(a.due_date)), due = list.filter(x => !x.paid_at), use = packageUse(list, ofPatient(data.consultations, p.id)), shown = all ? list : due;
  return <section className="card"><div className="card-head"><h2>Pagamentos</h2><button className="btn small ghost" onClick={() => setAdd(true)}><Plus size={16} />Cobrança</button></div>
    {use && <p className={use.left <= 0 ? 'alert' : 'hint'}>Pacote: {use.used} de {use.bought} consultas usadas.{use.left <= 0 ? ' Hora de renovar.' : ''}</p>}
    {!list.length ? <p className="hint">Nenhuma cobrança registrada.</p> : shown.length ? <PaymentList list={shown} showName={false} /> : <p className="hint">Tudo pago.</p>}{!all && list.length > due.length && <button className="inline" onClick={() => setAll(true)}>Ver histórico</button>}{add && <PaymentForm patientId={p.id} onClose={() => setAdd(false)} />}</section>;
}
