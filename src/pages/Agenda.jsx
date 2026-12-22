import { useState } from 'react';
import { CalendarPlus, Pencil, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { Confirm, Empty, Tag } from '../components/ui';
import ConsultationForm from '../components/ConsultationForm';
import { inviteLink, safeLink } from '../lib/online';
import { byDate, fmtTime, isoDate, toDate } from '../lib/format';

export default function Agenda({ go, startNew }) {
  const { data, save, say, profile } = useStore(), [form, setForm] = useState(startNew ? { mode: 'schedule' } : null), [cancel, setCancel] = useState(null), [tab, setTab] = useState('proximas');
  const today = isoDate(), day = c => isoDate(toDate(c.occurred_at)), patient = id => data.patients.find(p => p.id === id)?.full_name;
  const sched = data.consultations.filter(c => c.status === 'scheduled').sort(byDate('occurred_at'));
  const list = tab === 'proximas' ? sched.filter(c => day(c) >= today) : tab === 'pendentes' ? sched.filter(c => day(c) < today) : data.consultations.filter(c => c.status === 'done').sort(byDate('occurred_at')).reverse().slice(0, 100);
  const pend = sched.filter(c => day(c) < today).length, groups = [...new Set(list.map(day))];
  return <>
    <div className="page-head"><h1>Agenda</h1><button className="btn" onClick={() => setForm({ mode: 'schedule' })}><CalendarPlus size={18} />Agendar</button></div>
    <div className="toolbar"><div className="seg" role="group" aria-label="Mostrar">{[['proximas', 'Próximas'], ['pendentes', `Sem registro${pend ? ` (${pend})` : ''}`], ['feitas', 'Realizadas']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div></div>
    {groups.length ? groups.map(d => <section className="card day" key={d}><h2>{d === today ? 'Hoje, ' : ''}{toDate(d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <ul className="list">{list.filter(c => day(c) === d).map(c => <li key={c.id}><span className="when"><b>{fmtTime(c.occurred_at)}</b></span><button className="link grow" onClick={() => go('pacientes', c.patient_id, 'consultas')}>{patient(c.patient_id)}<small>{c.kind || 'Consulta'}</small></button>
        {c.status === 'scheduled' ? <><span className="mini"><button className="icon-btn" aria-label="Alterar consulta" onClick={() => setForm({ mode: 'schedule', c })}><Pencil size={17} /></button><button className="icon-btn" aria-label="Cancelar consulta" onClick={() => setCancel(c)}><X size={19} /></button></span><span className="acts">{safeLink(c.meeting_url) && <a className="btn small" href={safeLink(c.meeting_url)} target="_blank" rel="noopener noreferrer">Entrar na chamada</a>}<button className={`btn small${safeLink(c.meeting_url) ? ' ghost' : ''}`} onClick={() => setForm({ mode: 'record', c: { ...c, occurred_at: toDate(c.occurred_at) > new Date() ? new Date().toISOString() : c.occurred_at } })}>Atender</button>{inviteLink(c, data.patients.find(p => p.id === c.patient_id), profile) && <a className="btn small ghost" href={inviteLink(c, data.patients.find(p => p.id === c.patient_id), profile)} target="_blank" rel="noopener noreferrer">Avisar no WhatsApp</a>}</span></> : <Tag tone="good">Realizada</Tag>}</li>)}</ul></section>)
      : <section className="card"><Empty title={tab === 'pendentes' ? 'Nada pendente' : 'Nenhuma consulta aqui'} text={tab === 'pendentes' ? 'Consultas passadas que não foram registradas aparecem aqui.' : 'As consultas aparecem aqui, separadas por dia.'} /></section>}
    {form && <ConsultationForm consultation={form.c} mode={form.mode} onClose={() => setForm(null)} />}
    {cancel && <Confirm title="Cancelar consulta?" text={`O horário de ${patient(cancel.patient_id)} sai da agenda. O histórico do paciente não muda.`} action="Cancelar consulta" onClose={() => setCancel(null)} onConfirm={async () => { await save('consultations', { status: 'canceled' }, cancel.id); say('Consulta cancelada'); }} />}
  </>;
}
