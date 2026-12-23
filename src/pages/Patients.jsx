import { useState } from 'react';
import { ChevronRight, Search, UserPlus } from 'lucide-react';
import { useStore, ofPatient } from '../lib/store';
import { Avatar, Empty, Field, FormModal, Tag } from '../components/ui';
import { backLink } from '../lib/online';
import { patientPlans } from '../lib/plans';
import { ageFrom, fmtDate, fold, isoDate, toDate } from '../lib/format';

const BLANK = { full_name: '', birth_date: '', sex: '', phone: '', email: '', goals: '', allergies: '', restrictions: '', notes: '', active: true };

export function PatientForm({ patient, onClose, onSaved }) {
  const { save, say, data } = useStore();
  const [f, setF] = useState(() => Object.fromEntries(Object.keys(BLANK).map(k => [k, patient?.[k] ?? BLANK[k]])));
  const set = k => ({ value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  const twin = !patient && f.full_name.trim().length > 4 && data.patients.some(p => fold(p.full_name) === fold(f.full_name.trim()));
  async function submit() {
    if (!f.full_name.trim()) return 'Informe o nome completo.';
    if (f.birth_date && f.birth_date > isoDate()) return 'A data de nascimento está no futuro.';
    const row = await save('patients', { ...f, full_name: f.full_name.trim(), birth_date: f.birth_date || null }, patient?.id);
    say(patient ? 'Cadastro atualizado' : 'Paciente cadastrado'); onSaved?.(row);
  }
  return <FormModal title={patient ? 'Editar cadastro' : 'Novo paciente'} onClose={onClose} onSubmit={submit} wide submit="Salvar paciente"><div className="form">
    <Field label="Nome completo" full hint={twin ? 'Já existe um paciente com este nome.' : null}><input autoComplete="off" {...set('full_name')} /></Field>
    <Field label="Data de nascimento"><input type="date" max={isoDate()} {...set('birth_date')} /></Field>
    <Field label="Sexo" hint="Usado nas equações de energia"><select {...set('sex')}><option value="">Não informado</option><option value="female">Feminino</option><option value="male">Masculino</option><option value="other">Outro</option></select></Field>
    <Field label="Telefone"><input type="tel" autoComplete="off" {...set('phone')} /></Field><Field label="E-mail"><input type="email" autoComplete="off" {...set('email')} /></Field>
    <Field label="Objetivo nutricional" full><textarea rows="2" {...set('goals')} /></Field>
    <Field label="Alergias alimentares"><textarea rows="2" {...set('allergies')} /></Field><Field label="Restrições alimentares"><textarea rows="2" {...set('restrictions')} /></Field>
    <Field label="Observações" full><textarea rows="2" {...set('notes')} /></Field>
    <Field label="Situação"><select value={f.active ? '1' : '0'} onChange={e => setF({ ...f, active: e.target.value === '1' })}><option value="1">Em acompanhamento</option><option value="0">Inativo</option></select></Field>
  </div></FormModal>;
}

export default function Patients({ go, startNew }) {
  const { data, profile } = useStore(), [q, setQ] = useState(''), [show, setShow] = useState('ativos'), [adding, setAdding] = useState(startNew);
  const limit = isoDate(new Date(Date.now() - 60 * 864e5)), away = p => { const c = ofPatient(data.consultations, p.id), last = c.filter(x => x.status === 'done').map(x => isoDate(toDate(x.occurred_at))).sort().at(-1); return p.active && last && last < limit && !c.some(x => x.status === 'scheduled'); };
  const list = data.patients.filter(p => (show === 'todos' || (show === 'sumidos' && away(p)) || (show !== 'sumidos' && p.active === (show === 'ativos'))) && (fold(p.full_name).includes(fold(q.trim())) || (q.replace(/\D/g, '').length > 3 && (p.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, ''))))).sort((a, b) => a.full_name.localeCompare(b.full_name));
  return <>
    <div className="page-head"><h1>Pacientes</h1><button className="btn" onClick={() => setAdding(true)}><UserPlus size={18} />Novo paciente</button></div>
    <div className="toolbar"><label className="search"><Search size={18} /><input type="search" aria-label="Buscar paciente" placeholder="Nome ou telefone" value={q} onChange={e => setQ(e.target.value)} /></label>
      <div className="seg" role="group" aria-label="Situação">{[['ativos', 'Ativos'], ['inativos', 'Inativos'], ['sumidos', 'Sem retorno'], ['todos', 'Todos']].map(([k, l]) => <button key={k} aria-pressed={show === k} onClick={() => setShow(k)}>{l}</button>)}</div></div>
    <section className="card flush">{list.length ? <ul className={`rows${show === 'sumidos' ? ' stackact' : ''}`}>{list.map(p => {
      const age = ageFrom(p.birth_date), plans = patientPlans(data, p.id), last = ofPatient(data.consultations, p.id).filter(c => c.status === 'done').map(c => c.occurred_at).sort().at(-1);
      return <li key={p.id}><button onClick={() => go('pacientes', p.id)}><Avatar name={p.full_name} /><span className="grow"><b>{p.full_name}</b><small>{[age != null && `${age} anos`, p.goals].filter(Boolean).join(' · ') || 'Cadastro inicial'}</small><span className="chips"><i className={plans.calc ? 'on' : ''}>Nutricional{plans.calc ? '' : ' pendente'}</i><i className={plans.meal ? 'on' : ''}>Alimentar{plans.meal ? '' : ' pendente'}</i></span></span>{!p.active ? <Tag>Inativo</Tag> : <small className="only-wide">{last ? `Última consulta ${fmtDate(last)}` : 'Sem consultas'}</small>}<ChevronRight size={18} /></button>{show === 'sumidos' && backLink(p, profile) && <a className="btn small ghost" href={backLink(p, profile)} target="_blank" rel="noopener noreferrer">Chamar no WhatsApp</a>}</li>;
    })}</ul> : <Empty title={q ? 'Nenhum paciente encontrado' : 'Nenhum paciente aqui'} text={q ? 'Confira o nome ou mude o filtro.' : 'Cadastre o primeiro para começar o prontuário.'} />}</section>
    {adding && <PatientForm onClose={() => setAdding(false)} onSaved={p => go('pacientes', p.id)} />}
  </>;
}
