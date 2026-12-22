import { CalendarPlus, Calculator, UserPlus, ChevronRight } from 'lucide-react';
import { useStore, ofPatient } from '../lib/store';
import { Bars, Empty, Avatar, Spark } from '../components/ui';
import { Pattern } from '../components/Foods';
import { byDate, fmtDate, fmtTime, isoDate, num, toDate } from '../lib/format';

export default function Dashboard({ go }) {
  const { data, profile } = useStore(), now = new Date(), today = isoDate(now), month = today.slice(0, 7);
  const name = id => data.patients.find(p => p.id === id)?.full_name || '';
  const day = c => isoDate(toDate(c.occurred_at));
  const active = data.patients.filter(p => p.active), done = data.consultations.filter(c => c.status === 'done');
  const next = data.consultations.filter(c => c.status === 'scheduled' && day(c) >= today).sort(byDate('occurred_at'));
  const todays = next.filter(c => day(c) === today);
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); const k = isoDate(d).slice(0, 7); return { label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), value: done.filter(c => day(c).startsWith(k)).length }; });
  const limit = isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60));
  const away = active.map(p => ({ p, last: ofPatient(done, p.id).map(day).sort().at(-1), sched: ofPatient(next, p.id).length }))
    .filter(x => x.last && x.last < limit && !x.sched).sort((a, b) => a.last.localeCompare(b.last));
  const evo = active.map(p => { const l = ofPatient(data.body_assessments, p.id).filter(a => a.weight_kg).sort(byDate('measured_at')); return l.length > 1 && { p, from: l[0], to: l.at(-1), diff: l.at(-1).weight_kg - l[0].weight_kg, values: l.map(a => Number(a.weight_kg)) }; }).filter(Boolean).sort((a, b) => b.to.measured_at.localeCompare(a.to.measured_at)).slice(0, 5);
  const first = profile.full_name?.split(' ')[0];
  return <>
    <section className="hero"><Pattern />
      <div className="hero-text"><h1>{first ? `Olá, ${first}` : 'Olá'}</h1>
        <p>{todays.length ? `${todays.length === 1 ? 'Uma consulta marcada' : `${todays.length} consultas marcadas`} para hoje.` : 'Nenhuma consulta marcada para hoje.'}</p>
        <div className="hero-actions"><button className="btn" onClick={() => go('pacientes', null, 'novo')}><UserPlus size={18} />Novo paciente</button><button className="btn line" onClick={() => go('agenda', null, 'novo')}><CalendarPlus size={18} />Agendar</button><button className="btn line" onClick={() => go('calculadora')}><Calculator size={18} />Calcular</button></div></div>
      {next[0] && <button className="next" onClick={() => go('pacientes', next[0].patient_id, 'consultas')}><span>Próxima consulta</span><strong>{fmtTime(next[0].occurred_at)}</strong><b>{name(next[0].patient_id)}</b><small>{day(next[0]) === today ? 'Hoje' : fmtDate(next[0].occurred_at)}{next[0].kind ? ` · ${next[0].kind}` : ''}</small></button>}
    </section>
    <dl className="stats">
      <div><dt>Pacientes cadastrados</dt><dd>{data.patients.length}</dd></div><div><dt>Pacientes ativos</dt><dd>{active.length}</dd></div>
      <div><dt>Consultas neste mês</dt><dd>{done.filter(c => day(c).startsWith(month)).length}</dd></div><div><dt>Consultas agendadas</dt><dd>{next.length}</dd></div>
    </dl>
    <div className="cols">
      <section className="card"><h2>Agenda</h2>{next.length ? <ul className="rows">{next.slice(0, 5).map(c => <li key={c.id}><button onClick={() => go('pacientes', c.patient_id, 'consultas')}><span className="when"><b>{fmtTime(c.occurred_at)}</b><small>{day(c) === today ? 'Hoje' : fmtDate(c.occurred_at).slice(0, 5)}</small></span><span className="grow"><b>{name(c.patient_id)}</b><small>{c.kind || 'Consulta'}</small></span><ChevronRight size={18} /></button></li>)}</ul> : <Empty title="Agenda livre" text="Agende o próximo retorno para ele aparecer aqui." />}</section>
      <section className="card"><h2>Consultas realizadas por mês</h2><Bars data={months} label="Consultas realizadas por mês" /></section>
      <section className="card"><h2>Evolução de peso</h2>{evo.length ? <ul className="rows">{evo.map(({ p, from, to, diff, values }) => <li key={p.id}><button onClick={() => go('pacientes', p.id, 'medidas')}><Avatar name={p.full_name} /><span className="grow"><b>{p.full_name}</b><small>{num(from.weight_kg)} kg para {num(to.weight_kg)} kg</small></span><Spark values={values} /><strong>{diff > 0 ? '+' : ''}{num(diff)} kg</strong></button></li>)}</ul> : <Empty title="Sem comparação ainda" text="Aparece quando um paciente tem duas avaliações." />}</section>
      <section className="card"><h2>Sem retorno há mais de 60 dias</h2>{away.length ? <ul className="rows">{away.slice(0, 5).map(({ p, last }) => <li key={p.id}><button onClick={() => go('pacientes', p.id)}><Avatar name={p.full_name} /><span className="grow"><b>{p.full_name}</b><small>Última consulta em {fmtDate(last)}</small></span><ChevronRight size={18} /></button></li>)}</ul> : <Empty title="Tudo em dia" text="Nenhum paciente ativo está há mais de 60 dias sem voltar." />}</section>
    </div>
  </>;
}
