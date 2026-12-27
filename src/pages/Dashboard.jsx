import { useState } from 'react';
import { ChevronRight, Video } from 'lucide-react';
import { useStore, ofPatient } from '../lib/store';
import { Bars, Empty, Avatar, Spark } from '../components/ui';
import { Food, Pattern } from '../components/Foods';
import { missingText, patientPlans } from '../lib/plans';
import { brl, statusOf } from '../lib/money';
import { safeLink } from '../lib/online';
import { byDate, fmtDate, fmtTime, isoDate, num, toDate } from '../lib/format';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const DAY = 864e5;

// Dias até o próximo aniversário, contados pela data local.
function daysToBirthday(birth, now) {
  const b = toDate(birth), base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
  if (next < base) next = new Date(now.getFullYear() + 1, b.getMonth(), b.getDate());
  return Math.round((next - base) / DAY);
}

export default function Dashboard({ go }) {
  const { data, profile } = useStore(), [allCare, setAllCare] = useState(false), now = new Date(), today = isoDate(now), month = today.slice(0, 7);
  const patient = id => data.patients.find(p => p.id === id), name = id => patient(id)?.full_name || '', day = c => isoDate(toDate(c.occurred_at));
  const active = data.patients.filter(p => p.active), done = data.consultations.filter(c => c.status === 'done');
  const sched = data.consultations.filter(c => c.status === 'scheduled').sort(byDate('occurred_at'));
  const next = sched.filter(c => day(c) >= today), late = sched.filter(c => day(c) < today), todays = next.filter(c => day(c) === today);
  const [first, ...rest] = next, tomorrow = isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const label = c => day(c) === today ? 'Hoje' : day(c) === tomorrow ? 'Amanhã' : toDate(c.occurred_at).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '');

  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1), k = isoDate(d).slice(0, 7); return { label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), value: done.filter(c => day(c).startsWith(k)).length }; });
  const limit = isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60));
  const care = [
    ...late.map(c => ({ key: c.id, food: 'cenoura', title: name(c.patient_id), text: `Consulta de ${fmtDate(c.occurred_at).slice(0, 5)} sem registro`, on: () => go('pacientes', c.patient_id, `atender-${c.id}`) })),
    ...active.map(p => ({ p, due: ofPatient(data.payments, p.id).filter(x => statusOf(x) === 'late') })).filter(x => x.due.length).map(({ p, due }) => ({ key: `d${p.id}`, food: 'banana', title: p.full_name, text: `Pagamento em atraso: ${brl(due.reduce((t, x) => t + Number(x.amount), 0))}`, on: () => go('financeiro') })),
    ...active.filter(p => p.birth_date && daysToBirthday(p.birth_date, now) <= 7).map(p => { const n = daysToBirthday(p.birth_date, now); return { key: `b${p.id}`, food: 'cereja', title: p.full_name, text: n === 0 ? 'Faz aniversário hoje' : n === 1 ? 'Faz aniversário amanhã' : `Faz aniversário em ${n} dias`, on: () => go('pacientes', p.id) }; }),
    ...data.meal_plans.filter(m => m.status === 'active' && m.end_date && m.end_date <= isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7)) && patient(m.patient_id)?.active).map(m => ({ key: m.id, food: 'brocolis', title: name(m.patient_id), text: m.end_date < today ? 'Plano alimentar vencido' : `Plano alimentar termina em ${fmtDate(m.end_date).slice(0, 5)}`, on: () => go('pacientes', m.patient_id, 'planos') })),
    ...active.map(p => ({ p, text: [!p.consent_at && 'Termo de consentimento pendente', missingText(patientPlans(data, p.id))].filter(Boolean).join('. ') })).filter(x => x.text).map(({ p, text }) => ({ key: `v${p.id}`, food: 'maca', title: p.full_name, text, on: () => go('pacientes', p.id) })),
    ...active.map(p => ({ p, last: ofPatient(done, p.id).map(day).sort().at(-1) })).filter(x => x.last && x.last < limit && !ofPatient(sched, x.p.id).length).sort((a, b) => a.last.localeCompare(b.last)).map(({ p, last }) => ({ key: `r${p.id}`, food: 'ramo', title: p.full_name, text: `Sem retorno há ${Math.round((toDate(today) - toDate(last)) / DAY)} dias`, on: () => go('pacientes', p.id) })),
  ];
  const evo = active.map(p => { const l = ofPatient(data.body_assessments, p.id).filter(a => a.weight_kg).sort(byDate('measured_at')); return l.length > 1 && { p, to: l.at(-1), from: l[0], diff: l.at(-1).weight_kg - l[0].weight_kg, values: l.map(a => Number(a.weight_kg)) }; }).filter(Boolean).sort((a, b) => b.to.measured_at.localeCompare(a.to.measured_at)).slice(0, 4);
  const h = now.getHours(), hello = h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite', who = profile.full_name?.split(' ')[0];

  return <>
    <section className="hero"><Pattern scale={.85} />
      <div className="hero-text"><p className="date">{now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>{hello}{who ? `, ${who}` : ''}</h1>
        <p>{todays.length ? `${plural(todays.length, 'consulta', 'consultas')} hoje` : 'Sem consultas hoje'}{care.length ? ` e ${plural(care.length, 'lembrete', 'lembretes')}` : ''}.</p></div>
      <button className="me" aria-label="Ajustes" onClick={() => go('ajustes')}><Avatar name={profile.full_name || 'N'} photo={profile.photo} /></button>
      {first && <article className="next"><span>{label(first)} · {first.kind || 'Consulta'}</span><strong>{fmtTime(first.occurred_at)}</strong><b>{name(first.patient_id)}</b><div className="next-acts">{safeLink(first.meeting_url) && <a className="btn call" href={safeLink(first.meeting_url)} target="_blank" rel="noopener noreferrer"><Video size={18} />Entrar na chamada</a>}<button className={`btn${safeLink(first.meeting_url) ? ' ghost' : ''}`} onClick={() => go('pacientes', first.patient_id, `atender-${first.id}`)}>Atender</button><button className="btn ghost" onClick={() => go('pacientes', first.patient_id)}>Ver ficha</button></div></article>}
    </section>

    <nav className="tiles" aria-label="Atalhos">{[['Novo paciente', 'morango', 'pacientes', 'novo'], ['Agendar', 'limao', 'agenda', 'novo'], ['Cobrança', 'banana', 'financeiro', 'novo'], ['Modelos', 'abacate', 'modelos', null]].map(([l, f, page, tab]) => <button key={l} onClick={() => go(page, null, tab)}><Food name={f} size={38} /><span>{l}</span></button>)}</nav>

    {!data.patients.length ? <section className="card welcome"><Food name="morango" size={92} /><h2>Tudo pronto para começar</h2><p>Cadastre o primeiro paciente. A agenda, os lembretes e a evolução aparecem aqui conforme os registros forem feitos.</p><button className="btn" onClick={() => go('pacientes', null, 'novo')}>Cadastrar paciente</button></section> : <div className="cols">
      <section className="card"><h2>Lembretes</h2>{care.length ? <ul className="rows care">{care.slice(0, allCare ? undefined : 5).map(c => <li key={c.key}><button onClick={c.on}><Food name={c.food} size={30} /><span className="grow"><b>{c.title}</b><small>{c.text}</small></span><ChevronRight size={18} /></button></li>)}{!allCare && care.length > 5 && <li><button className="more-btn" onClick={() => setAllCare(true)}>Ver os {care.length} lembretes</button></li>}</ul> : <Empty title="Tudo em dia" text="Consultas sem registro, aniversários, planos faltando ou vencendo e pacientes sem retorno aparecem aqui." />}</section>
      <section className="card"><div className="card-head"><h2>Próximas consultas</h2><button className="inline" onClick={() => go('agenda')}>Ver agenda</button></div>{rest.length ? <ul className="rows">{rest.slice(0, 5).map(c => <li key={c.id}><button onClick={() => go('pacientes', c.patient_id)}><span className="when"><b>{fmtTime(c.occurred_at)}</b></span><span className="grow"><b>{name(c.patient_id)}</b><small>{label(c)} · {c.kind || 'Consulta'}</small></span><ChevronRight size={18} /></button></li>)}</ul> : <Empty title={first ? 'Nada depois dessa' : 'Agenda livre'} text="Os próximos horários aparecem aqui." />}</section>
    </div>}
    {data.patients.length > 0 && <details className="more"><summary>Seus números</summary><div className="cols">
      <section className="card"><h2>Evolução de peso</h2>{evo.length ? <ul className="rows">{evo.map(({ p, from, to, diff, values }) => <li key={p.id}><button onClick={() => go('pacientes', p.id, 'medidas')}><Avatar name={p.full_name} /><span className="grow"><b>{p.full_name}</b><small>{num(from.weight_kg)} kg para {num(to.weight_kg)} kg</small></span><Spark values={values} /><strong>{diff > 0 ? '+' : ''}{num(diff)} kg</strong></button></li>)}</ul> : <Empty title="Sem comparação ainda" text="Aparece quando um paciente tem duas avaliações." />}</section>
      <section className="card"><h2>Pacientes e consultas</h2><dl className="counts"><div><dd>{active.length}</dd><dt>pacientes ativos</dt></div><div><dd>{data.patients.length}</dd><dt>cadastrados</dt></div><div><dd>{done.filter(c => day(c).startsWith(month)).length}</dd><dt>consultas no mês</dt></div></dl><Bars data={months} label="Consultas realizadas por mês" /><p className="hint">Consultas realizadas nos últimos 6 meses</p></section>
    </div></details>}
  </>;
}
