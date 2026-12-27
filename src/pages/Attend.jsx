import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Plus, Trash2, Video } from 'lucide-react';
import { useStore, ofPatient } from '../lib/store';
import { Field, NumInput } from '../components/ui';
import { clean, FIRST, hasValue, isReturn, RECALL_MEALS, RETURN } from '../lib/anamnesis';
import { ageFrom, byDate, fmtDate, isoDate, isoTime, num, parseNum, toDate } from '../lib/format';
import { safeLink } from '../lib/online';
import { patientPlans } from '../lib/plans';
import { calculateBmi, classifyBmi } from '../lib/nutrition';
import { guard } from '../lib/guard';

function Choices({ label, options, value, multi, onChange }) {
  const on = o => multi ? (Array.isArray(value) ? value : []).includes(o) : value === o;
  function pick(o) {
    if (!multi) return onChange(on(o) ? '' : o);
    const cur = Array.isArray(value) ? value : [];
    if (on(o)) return onChange(cur.filter(x => x !== o));
    onChange(o === 'Nenhum' ? ['Nenhum'] : [...cur.filter(x => x !== 'Nenhum'), o]);
  }
  // resposta antiga em texto livre continua visível
  const legacy = !multi && value && !options.includes(value) ? value : null;
  return <fieldset className="choices full"><legend>{label}</legend><div>{options.map(o => <button type="button" key={o} aria-pressed={on(o)} onClick={() => pick(o)}>{o}</button>)}{legacy && <button type="button" aria-pressed="true" onClick={() => onChange('')}>{legacy}</button>}</div></fieldset>;
}

function Recall({ value, onChange }) {
  const old = typeof value === 'string' ? [{ meal: 'Anotação', time: '', text: value }] : value || [];
  const rows = [...RECALL_MEALS.map(meal => old.find(r => r.meal === meal) || { meal, time: '', text: '' }), ...old.filter(r => !RECALL_MEALS.includes(r.meal))];
  const set = (meal, patch) => onChange(rows.map(r => r.meal === meal ? { ...r, ...patch } : r));
  return <div className="recall full"><p className="hint">Anote o que comeu e a quantidade aproximada. Deixe em branco o que não houve.</p>{rows.map(r => <div key={r.meal}><b>{r.meal}</b><input type="time" aria-label={`Horário: ${r.meal}`} value={r.time || ''} onChange={e => set(r.meal, { time: e.target.value })} /><textarea rows="1" aria-label={`O que comeu: ${r.meal}`} value={r.text} onChange={e => set(r.meal, { text: e.target.value })} /></div>)}</div>;
}

export default function Attend({ p, consultId, go }) {
  const { data, save, say, profile } = useStore(), all = ofPatient(data.consultations, p.id).sort(byDate('occurred_at'));
  const [c] = useState(() => all.find(x => x.id === consultId) || null);
  const [f, setF] = useState(() => {
    const now = new Date(), when = c && toDate(c.occurred_at) <= now ? toDate(c.occurred_at) : now, had = all.some(x => x.status === 'done' && x.id !== c?.id);
    return { date: isoDate(when), time: isoTime(when), kind: c?.kind || (had ? 'Retorno' : 'Primeira consulta'), a: { ...(c?.anamnesis || {}) }, notes: c?.clinical_notes || '', weight: '', next_date: '', next_time: '' };
  });
  const [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [open, setOpen] = useState(0), refs = useRef([]), saved = useRef({ id: c?.id });
  useEffect(() => { guard.dirty = dirty; const h = e => dirty && e.preventDefault(); addEventListener('beforeunload', h); return () => { guard.dirty = false; removeEventListener('beforeunload', h); }; }, [dirty]);
  const change = patch => { setF(o => ({ ...o, ...patch })); setDirty(true); }, answer = (k, v) => { setF(o => ({ ...o, a: { ...o.a, [k]: v } })); setDirty(true); };

  const ret = isReturn(f.kind), sections = ret ? RETURN : FIRST, editing = c?.status === 'done';
  const before = all.filter(x => x.status === 'done' && x.id !== c?.id && x.occurred_at < new Date(`${f.date || isoDate()}T${f.time || '23:59'}:59`).toISOString()).at(-1);
  const bodies = ofPatient(data.body_assessments, p.id).sort(byDate('measured_at')), lastW = bodies.filter(b => b.weight_kg).at(-1), lastH = bodies.filter(b => b.height_cm).at(-1), { calc } = patientPlans(data, p.id);
  const bmi = calculateBmi(lastW?.weight_kg, lastH?.height_cm);
  const deals = f.a.agreements?.length ? f.a.agreements : [''], promised = before?.anamnesis?.agreements || [], kept = f.a.kept || [];
  const link = c?.status === 'scheduled' ? safeLink(c.meeting_url) : '';
  const setDeal = (i, v) => answer('agreements', deals.map((x, j) => j === i ? v : x));
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return isoDate(d); };
  function step(i) { setOpen(i); requestAnimationFrame(() => refs.current[i]?.scrollIntoView({ block: 'start' })); }

  async function submit(e) {
    e.preventDefault(); if (busy) return; setError('');
    const when = new Date(`${f.date}T${f.time}:00`), w = parseNum(f.weight), a = clean(f.a);
    if (Number.isNaN(+when)) return setError('Informe a data e o horário da consulta.');
    if (when > new Date()) return setError('A consulta registrada não pode estar no futuro.');
    if (f.weight && !(w >= 20 && w <= 400)) return setError('Confira o peso informado, em kg.');
    const next = f.next_date ? new Date(`${f.next_date}T${f.next_time || '00:00'}:00`) : null;
    if (f.next_date && !f.next_time) return setError('Escolha o horário do retorno.');
    if (next && next <= new Date()) return setError('O retorno precisa ser em uma data futura.');
    setBusy(true);
    try {
      // cada parte é marcada ao salvar, para uma nova tentativa não duplicar nada
      const r = await save('consultations', { patient_id: p.id, occurred_at: when.toISOString(), kind: f.kind, anamnesis: a, clinical_notes: f.notes.trim(), status: 'done' }, saved.current.id); saved.current.id = r.id;
      if (w && !saved.current.weight) { await save('body_assessments', { patient_id: p.id, measured_at: f.date, weight_kg: w, height_cm: lastH?.height_cm ?? null, circumferences: {}, skinfolds: {}, measured_by: 'patient', notes: '' }); saved.current.weight = true; }
      if (next && !saved.current.next) { await save('consultations', { patient_id: p.id, occurred_at: next.toISOString(), kind: 'Retorno', status: 'scheduled', anamnesis: {}, clinical_notes: '', meeting_url: safeLink(profile.meeting_url) || null }); saved.current.next = true; }
      guard.dirty = false; setDirty(false); say(next ? 'Consulta salva e retorno agendado' : 'Consulta salva'); go('pacientes', p.id, 'consultas');
    } catch (err) { console.error(err); setError('Não foi possível salvar tudo. Confira a internet e toque em Salvar de novo; o que você escreveu continua aqui.'); setBusy(false); }
  }

  const field = q => {
    if (q.only && p.sex && p.sex !== q.only) return null;
    if (q.type === 'um' || q.type === 'varios') return <Choices key={q.key} label={q.label} options={q.options} multi={q.type === 'varios'} value={f.a[q.key]} onChange={v => answer(q.key, v)} />;
    if (q.type === 'recordatorio') return <Recall key={q.key} value={f.a[q.key]} onChange={v => answer(q.key, v)} />;
    return <Field key={q.key} label={q.label} hint={q.hint} full><textarea rows={q.type === 'linha' ? 1 : 2} value={f.a[q.key] || ''} onChange={e => answer(q.key, e.target.value)} /></Field>;
  };
  const part = (title, i, count, body) => <section className={`card part${open === i ? ' open' : ''}`} key={title} ref={el => { refs.current[i] = el; }}>
    <button type="button" className="part-head" aria-expanded={open === i} onClick={() => open === i ? setOpen(-1) : step(i)}><span>{title}</span><small>{count ? `${count} ${count === 1 ? 'resposta' : 'respostas'}` : ''}</small></button>
    {open === i && <div className="form">{body}{i < sections.length && <button type="button" className="btn ghost full" onClick={() => step(i + 1)}>Próxima: {sections[i + 1]?.[0] || 'Diagnóstico e conduta'}</button>}</div>}</section>;

  const last = sections.length;
  return <form className="attend" onSubmit={submit} noValidate>
    <div className="page-head"><button type="button" className="btn ghost" onClick={() => go('pacientes', p.id, 'consultas')}><ArrowLeft size={18} />Ficha</button><span className="grow" />{link && <a className="btn ghost" href={link} target="_blank" rel="noopener noreferrer"><Video size={18} />Chamada</a>}<button className="btn wide-only" disabled={busy}>{busy ? 'Salvando…' : 'Salvar consulta'}</button></div>
    <header><h1>{p.full_name}</h1><p>{editing ? 'Editando consulta' : 'Consulta em andamento'}</p></header>
    {!p.consent_at && !editing && <p className="alert"><b>Termo de consentimento pendente.</b> O aceite precisa ser registrado antes do primeiro atendimento, no Resumo da ficha.</p>}
    {p.allergies && <p className="alert allergy"><b>Alergia:</b> {p.allergies}</p>}
    <div className="attend-grid"><div>
      <section className="card"><div className="form three"><Field label="Tipo"><select value={f.kind} onChange={e => { change({ kind: e.target.value }); setOpen(0); }}>{['Primeira consulta', 'Retorno', 'Reavaliação', 'Alta'].concat(['Primeira consulta', 'Retorno', 'Reavaliação', 'Alta'].includes(f.kind) ? [] : [f.kind]).map(k => <option key={k}>{k}</option>)}</select></Field><Field label="Data"><input type="date" max={isoDate()} value={f.date} onChange={e => change({ date: e.target.value })} /></Field><Field label="Horário"><input type="time" value={f.time} onChange={e => change({ time: e.target.value })} /></Field></div></section>
      {ret && promised.length > 0 && <section className="card"><h2>Combinados da última consulta</h2><p className="hint">Marque o que o paciente conseguiu fazer.</p>{promised.map(t => <label className="check" key={t}><input type="checkbox" checked={kept.includes(t)} onChange={e => answer('kept', e.target.checked ? [...kept, t] : kept.filter(x => x !== t))} />{t}</label>)}</section>}
      {sections.map(([title, qs], i) => part(title, i, qs.filter(q => hasValue(f.a[q.key])).length, qs.map(field)))}
      {part('Diagnóstico e conduta', last, (hasValue(f.a.diagnosis) ? 1 : 0) + (f.notes.trim() ? 1 : 0) + (hasValue(f.a.agreements) ? 1 : 0), <>
        <Field label="Diagnóstico nutricional" hint="Fica no prontuário e no relatório." full><textarea rows="2" value={f.a.diagnosis || ''} onChange={e => answer('diagnosis', e.target.value)} /></Field>
        <Field label="Conduta e observações" hint="Só você vê. Não vai para o paciente." full><textarea rows="4" value={f.notes} onChange={e => change({ notes: e.target.value })} /></Field>
        <fieldset className="deals full"><legend>Combinados com o paciente</legend><p className="hint">Um por linha. Podem ser enviados pelo WhatsApp e aparecem no próximo retorno.</p>{deals.map((d, i) => <div key={i}><input aria-label={`Combinado ${i + 1}`} placeholder={i ? '' : 'Ex.: incluir uma fruta no café da manhã'} value={d} onChange={e => setDeal(i, e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (d.trim()) answer('agreements', [...deals, '']); } }} /><button type="button" className="icon-btn" aria-label={`Remover combinado ${i + 1}`} onClick={() => answer('agreements', deals.filter((_, j) => j !== i))}><Trash2 size={17} /></button></div>)}<button type="button" className="btn small ghost" onClick={() => answer('agreements', [...deals, ''])}><Plus size={16} />Combinado</button></fieldset>
        {!editing && <><Field label="Peso informado hoje" hint="Opcional. Entra na evolução."><NumInput unit="kg" value={f.weight} onChange={e => change({ weight: e.target.value })} /></Field>
          <fieldset className="choices full"><legend>Agendar retorno</legend><div>{[15, 30, 45, 60].map(n => <button type="button" key={n} aria-pressed={f.next_date === inDays(n)} onClick={() => change({ next_date: f.next_date === inDays(n) ? '' : inDays(n), next_time: f.next_time || f.time })}>Em {n} dias</button>)}</div></fieldset>
          <Field label="Data do retorno"><input type="date" min={isoDate()} value={f.next_date} onChange={e => change({ next_date: e.target.value })} /></Field><Field label="Horário do retorno"><input type="time" value={f.next_time} onChange={e => change({ next_time: e.target.value })} /></Field></>}
      </>)}
      {error && <p className="alert" role="alert">{error}</p>}
    </div>
    <aside className="card context"><h2>Sobre o paciente</h2><dl className="info">{[['Idade', ageFrom(p.birth_date) != null && `${ageFrom(p.birth_date)} anos`], ['Objetivo', p.goals], ['Restrições', p.restrictions], ['Último peso', lastW && `${num(lastW.weight_kg)} kg em ${fmtDate(lastW.measured_at)}`], ['IMC', bmi && `${num(bmi)}, ${classifyBmi(bmi, ageFrom(p.birth_date)).label.toLowerCase()}`], ['Meta de energia', calc && `${num(calc.results.vet, 0)} kcal`], ['Observações', p.notes]].filter(r => r[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="pre">{v}</dd></div>)}</dl>
      {before && <><h2>Consulta de {fmtDate(before.occurred_at)}</h2><p className="pre">{before.clinical_notes || 'Sem conduta registrada.'}</p></>}</aside></div>
    <div className="dock"><p className="grow">{dirty ? 'Ainda não salvo' : editing ? 'Sem mudanças' : 'Pronta para preencher'}</p><button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Salvar consulta'}</button></div>
  </form>;
}
