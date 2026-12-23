import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ClipboardPlus, Copy, FileDown, FileText, Pencil, Plus, Ruler, Trash2, Utensils } from 'lucide-react';
import { useStore, ofPatient } from '../lib/store';
import { Avatar, Confirm, Empty, Field, FormModal, Group, LineChart, NumInput, Tag } from '../components/ui';
import { PatientForm } from './Patients';
import ConsultationForm from '../components/ConsultationForm';
import Attend from './Attend';
import { answers } from '../lib/anamnesis';
import Calculator from './Calculator';
import PlanEditor, { newPlan } from './PlanEditor';
import { ageFrom, byDate, fmtDate, fmtTime, isoDate, num, parseNum, SEX, toDate, toInput } from '../lib/format';
import { bodyFatFromSkinfolds, calculateBmi, classifyBmi, SKINFOLDS, waistHipRatio } from '../lib/nutrition';
import { attention, evaluate, MARKERS, STATUS } from '../lib/exams';
import ConsentCard from '../components/ConsentCard';
import { PatientPayments } from '../components/Payments';
import ShoppingModal from '../components/ShoppingModal';
import { planDay } from '../lib/menus';
import { dealsLink, measuresLink, questionsLink } from '../lib/online';
import { checkFile } from '../lib/db';
import { patientPlans } from '../lib/plans';
import { usePdf } from '../lib/usePdf';

const TABS = [['resumo', 'Resumo'], ['calculos', 'Plano nutricional'], ['planos', 'Plano alimentar'], ['consultas', 'Consultas'], ['medidas', 'Medidas'], ['exames', 'Exames'], ['documentos', 'Documentos']];
const BY = { patient: 'Medidas informadas pelo paciente', professional: 'Medidas feitas por um profissional' };
const CIRC = { arm: 'Braço', forearm: 'Antebraço', chest: 'Tórax', abdomen: 'Abdome', thigh: 'Coxa', calf: 'Panturrilha', neck: 'Pescoço' };

export default function PatientDetail({ id, tab, go }) {
  const { data } = useStore(), p = data.patients.find(x => x.id === id), [edit, setEdit] = useState(false), tabs = useRef(null);
  useEffect(() => { const n = tabs.current, on = n?.querySelector('[aria-current]'); if (on) n.scrollLeft = on.offsetLeft - n.offsetLeft - (n.clientWidth - on.offsetWidth) / 2; }, [tab]);
  if (!p) return <section className="card"><Empty title="Paciente não encontrado"><button className="btn" onClick={() => go('pacientes')}>Ver pacientes</button></Empty></section>;
  const age = ageFrom(p.birth_date), cut = (tab || '').indexOf('-'), base = cut < 0 ? tab : tab.slice(0, cut), fresh = cut < 0 ? '' : tab.slice(cut + 1), t = TABS.some(([k]) => k === base) ? base : 'resumo';
  if (base === 'atender') return <Attend p={p} consultId={fresh} go={go} key={id + fresh} />;
  const View = { resumo: Summary, consultas: Consultations, medidas: Measures, exames: Exams, calculos: Calcs, planos: Plans, documentos: Documents }[t];
  return <>
    <button className="back" onClick={() => go('pacientes')}><ArrowLeft size={18} />Pacientes</button>
    <header className="patient-head"><Avatar name={p.full_name} /><div className="grow"><h1>{p.full_name}</h1><p>{[age != null && `${age} anos`, SEX[p.sex], !p.active && 'Inativo'].filter(Boolean).join(' · ')}</p></div><button className="btn ghost" onClick={() => setEdit(true)} aria-label="Editar cadastro"><Pencil size={17} /><span className="only-wide">Editar cadastro</span></button></header>
    {p.allergies && <p className="alert allergy"><b>Alergia:</b> {p.allergies}</p>}
    <nav ref={tabs} className="tabs" aria-label="Prontuário">{TABS.map(([k, l]) => <button key={k} aria-current={k === t ? 'page' : undefined} onClick={() => go('pacientes', id, k)}>{l}</button>)}</nav>
    <View p={p} go={go} startNew={fresh === 'novo'} key={id + t} />{edit && <PatientForm patient={p} onClose={() => setEdit(false)} />}
  </>;
}

const useSorted = (table, p, key) => ofPatient(useStore().data[table], p.id).sort(byDate(key));

function PlanLinks({ p, go }) {
  const { data } = useStore(), { calc, meal, outdated } = patientPlans(data, p.id), open = k => go('pacientes', p.id, k), kcal = meal && planDay(meal).kcal;
  const w = ofPatient(data.body_assessments, p.id), need = [!['female', 'male'].includes(p.sex) && 'sexo', !p.birth_date && 'nascimento', !w.some(a => a.weight_kg) && 'peso', !w.some(a => a.height_cm) && 'altura'].filter(Boolean);
  return <section className="card links" aria-label="Planos do paciente">
    <div><header><h2>Plano nutricional</h2><Tag tone={calc ? 'good' : 'neutral'}>{calc ? 'Definido' : 'Pendente'}</Tag></header>
      {calc ? <><p className="big">{num(calc.results.vet, 0)} <small>kcal por dia</small></p><p className="hint">Proteínas {calc.results.macros.p} g, carboidratos {calc.results.macros.c} g, gorduras {calc.results.macros.f} g. Definido em {fmtDate(calc.calculated_at)}.</p><button className="btn small ghost" onClick={() => open('calculos')}>Ver metas</button></>
        : <><p className="hint">Metas de calorias e macronutrientes.{need.length ? ` Falta informar: ${need.join(', ')}.` : ' Os dados já estão prontos para o cálculo.'}</p><button className="btn small" onClick={() => open('calculos')}>Definir metas</button></>}</div>
    <div><header><h2>Plano alimentar</h2><Tag tone={meal?.status === 'active' ? 'good' : 'neutral'}>{!meal ? 'Pendente' : meal.status === 'active' ? 'Em uso' : 'Rascunho'}</Tag></header>
      {meal ? <><p className="big">{num(kcal, 0)} <small>kcal no cardápio</small></p><p className="hint">{meal.title}, com {meal.meals.length} refeições.{outdated ? ' As metas mudaram depois deste cardápio.' : calc ? ` Diferença da meta: ${kcal - calc.results.vet > 0 ? '+' : ''}${num(kcal - calc.results.vet, 0)} kcal.` : ''}</p><button className="btn small ghost" onClick={() => open('planos')}>Ver cardápio</button></>
        : <><p className="hint">{calc ? 'Já começa com as metas do plano nutricional.' : 'Defina as metas primeiro, para o cardápio já nascer com elas.'}</p><button className={`btn small${calc ? '' : ' ghost'}`} onClick={() => open('planos-novo')}>Montar cardápio</button></>}</div>
  </section>;
}

function Summary({ p, go }) {
  const { remove, say, db, data } = useStore(), [del, setDel] = useState(false);
  const as = useSorted('body_assessments', p, 'measured_at'), cs = useSorted('consultations', p, 'occurred_at'), last = as.at(-1), w = as.filter(a => a.weight_kg);
  const bmi = last && calculateBmi(last.weight_kg, last.height_cm), cls = classifyBmi(bmi, ageFrom(p.birth_date)), next = cs.find(c => c.status === 'scheduled' && isoDate(toDate(c.occurred_at)) >= isoDate()), prev = cs.filter(c => c.status === 'done').at(-1);
  const contact = [['Telefone', p.phone], ['E-mail', p.email], ['Nascimento', p.birth_date && fmtDate(p.birth_date)], ['Objetivo', p.goals], ['Restrições', p.restrictions], ['Observações', p.notes]].filter(r => r[1]);
  const act = k => go('pacientes', p.id, k === 'consultas' ? 'atender-novo' : `${k}-novo`);
  return <>
    <div className="quick"><button className="btn" onClick={() => act('consultas')}><ClipboardPlus size={20} />Nova consulta</button><button className="btn" onClick={() => act('medidas')}><Ruler size={20} />Novas medidas</button><button className="btn" onClick={() => act('planos')}><Utensils size={20} />Novo cardápio</button></div>
    {!p.consent_at && <ConsentCard p={p} />}
    <PlanLinks p={p} go={go} />
    <Attention p={p} exams={ofPatient(data.exams, p.id)} go={go} />
    <dl className="stats"><div><dt>Peso atual</dt><dd>{last?.weight_kg ? `${num(last.weight_kg)} kg` : '—'}</dd></div><div><dt>IMC</dt><dd>{num(bmi)}</dd>{bmi && <Tag tone={cls.tone}>{cls.label}</Tag>}</div><div><dt>Última consulta</dt><dd>{prev ? fmtDate(prev.occurred_at).slice(0, 5) : '—'}</dd></div><div><dt>Próxima consulta</dt><dd>{next ? fmtDate(next.occurred_at).slice(0, 5) : '—'}</dd></div></dl>
    <div className="cols"><section className="card"><h2>Peso</h2>{w.length > 1 ? <LineChart label="Peso" unit="kg" points={w.map(a => ({ x: a.measured_at, y: Number(a.weight_kg) }))} /> : <Empty title="Ainda sem evolução" text="O gráfico aparece com duas avaliações."><button className="btn small" onClick={() => go('pacientes', p.id, 'medidas')}>Registrar medidas</button></Empty>}</section>
      <section className="card"><h2>Cadastro</h2><dl className="info">{contact.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      <PatientPayments p={p} />{p.consent_at && <ConsentCard p={p} />}
      <section className="card"><h2>Última conduta</h2><p className="pre">{prev?.anamnesis?.diagnosis && <><b>Diagnóstico:</b> {prev.anamnesis.diagnosis}{'\n'}</>}{prev?.clinical_notes || (prev?.anamnesis?.diagnosis ? '' : 'Nenhuma conduta registrada.')}</p></section></div>
    <button className="btn ghost danger-text" onClick={() => setDel(true)}><Trash2 size={17} />Excluir paciente</button>
    {del && <Confirm title={`Excluir ${p.full_name}?`} text="Isso apaga também consultas, medidas, exames, cálculos e planos, e não dá para desfazer. Para só tirar da lista, mude a situação para Inativo no cadastro. Verifique antes o prazo legal de guarda do prontuário." action="Excluir tudo" onClose={() => setDel(false)} onConfirm={async () => { await db.removeFiles(ofPatient(data.exams, p.id).map(e => e.file_path).filter(Boolean)); await remove('patients', p.id); say('Paciente excluído'); go('pacientes'); }} />}
  </>;
}

function Consultations({ p, go }) {
  const { remove, say, profile } = useStore(), all = useSorted('consultations', p, 'occurred_at').filter(c => c.status !== 'canceled'), list = [...all].reverse(), [form, setForm] = useState(null), [del, setDel] = useState(null), [pdf, busy] = usePdf();
  const attend = c => go('pacientes', p.id, `atender-${c ? c.id : 'novo'}`), next = c => all.find(x => x.status === 'scheduled' && x.occurred_at > c.occurred_at && toDate(x.occurred_at) > new Date());
  return <><div className="page-head sub"><h2>Consultas e anamnese</h2><button className="btn ghost" onClick={() => setForm({})}>Agendar</button><button className="btn" onClick={() => attend()}><Plus size={18} />Nova consulta</button></div>
    {!all.some(c => c.status === 'done') && questionsLink(p, profile) && <div className="linkbar ok"><span>Antes da primeira consulta, o paciente pode adiantar as respostas pelo WhatsApp.</span><a className="btn small ghost" href={questionsLink(p, profile)} target="_blank" rel="noopener noreferrer">Enviar perguntas</a></div>}
    {list.length ? list.map((c, i) => { const deals = c.anamnesis?.agreements || [], kept = c.anamnesis?.kept || [], qa = answers(c), wa = deals.length > 0 && dealsLink(c, next(c), p, profile); return <article className="card visit" key={c.id}><header><div className="grow"><h3>{fmtDate(c.occurred_at)}</h3><small>{fmtTime(c.occurred_at)} · {c.kind || 'Consulta'}</small></div>{c.status === 'scheduled' && <Tag tone="warn">Agendada</Tag>}<button className="btn small ghost" onClick={() => attend(c)}>{c.status === 'scheduled' ? 'Atender' : 'Editar'}</button><button className="icon-btn" aria-label="Excluir consulta" onClick={() => setDel(c)}><Trash2 size={17} /></button></header>
      {c.anamnesis?.diagnosis && <div><small>Diagnóstico nutricional</small><p className="pre">{c.anamnesis.diagnosis}</p></div>}
      {c.clinical_notes && <div><small>Conduta</small><p className="pre">{c.clinical_notes}</p></div>}
      {deals.length > 0 && <div><small>Combinados</small><ul className="dots">{deals.map(d => <li key={d}>{d}</li>)}</ul><div className="acts">{wa && <a className="btn small ghost" href={wa} target="_blank" rel="noopener noreferrer">Enviar no WhatsApp</a>}<button className="btn small ghost" disabled={busy} onClick={() => pdf('guidancePdf', { patient: p, title: 'Combinados da consulta', text: `Consulta de ${fmtDate(c.occurred_at)}\n\n${deals.map(d => `•  ${d}`).join('\n')}` }, 'combinados')}><FileDown size={16} />PDF</button></div></div>}
      {kept.length > 0 && <div><small>Cumpriu do combinado anterior</small><ul className="dots">{kept.map(d => <li key={d}>{d}</li>)}</ul></div>}
      {qa.length > 0 && <details className="more" open={i === 0 || undefined}><summary>Anamnese ({qa.length} {qa.length === 1 ? 'resposta' : 'respostas'})</summary><dl className="info">{qa.map(([k, l, v]) => <div key={k}><dt>{l}</dt><dd className="pre">{v}</dd></div>)}</dl></details>}</article>; })
      : <section className="card"><Empty title="Nenhuma consulta registrada" text="A primeira consulta traz a anamnese completa. Os retornos são mais curtos." /></section>}
    {form && <ConsultationForm patientId={p.id} consultation={form.c} onClose={() => setForm(null)} />}
    {del && <Confirm title="Excluir esta consulta?" text={`O registro de ${fmtDate(del.occurred_at)} sai do prontuário e não dá para desfazer.`} action="Excluir consulta" onClose={() => setDel(null)} onConfirm={async () => { await remove('consultations', del.id); say('Consulta excluída'); }} />}</>;
}

function MeasureForm({ p, item: a, prev, onClose }) {
  const { save, say } = useStore(), pick = (o, keys) => Object.fromEntries(Object.keys(keys).map(k => [k, toInput(o?.[k])]));
  const [f, setF] = useState({ date: a?.measured_at || isoDate(), weight_kg: toInput(a?.weight_kg), height_cm: toInput(a?.height_cm ?? prev?.height_cm), waist_cm: toInput(a?.waist_cm), hip_cm: toInput(a?.hip_cm), body_fat_pct: toInput(a?.body_fat_pct), body_fat_method: a?.body_fat_method || '', muscle_mass_kg: toInput(a?.muscle_mass_kg), measured_by: a?.measured_by || 'patient', notes: a?.notes || '', c: pick(a?.circumferences, CIRC), s: pick(a?.skinfolds, SKINFOLDS) });
  const set = k => ({ value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) }), sub = (g, k) => ({ value: f[g][k], onChange: e => setF({ ...f, [g]: { ...f[g], [k]: e.target.value } }) });
  const folds = Object.fromEntries(Object.entries(f.s).map(([k, v]) => [k, parseNum(v)])), est = bodyFatFromSkinfolds({ sex: p.sex, age: ageFrom(p.birth_date, toDate(f.date) || new Date()), folds }), bmi = calculateBmi(parseNum(f.weight_kg), parseNum(f.height_cm));
  async function submit() {
    const keys = ['weight_kg', 'height_cm', 'waist_cm', 'hip_cm', 'body_fat_pct', 'muscle_mass_kg'], v = Object.fromEntries(keys.map(k => [k, parseNum(f[k])]));
    const clean = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, parseNum(x)]).filter(([, x]) => x > 0));
    if (!f.date || f.date > isoDate()) return 'Confira a data da avaliação.';
    if ([...keys.map(k => f[k]), ...Object.values(f.c), ...Object.values(f.s)].some(x => x !== '' && !(parseNum(x) > 0))) return 'Há um valor que não é número. Use só números, como 72,5.';
    if (v.height_cm && (v.height_cm < 40 || v.height_cm > 250)) return 'A altura é em centímetros, por exemplo 165.';
    if (v.weight_kg && v.weight_kg > 400) return 'Confira o peso em kg.';
    if (v.body_fat_pct && v.body_fat_pct > 75) return 'Confira o percentual de gordura.';
    const c = clean(f.c), s = clean(f.s); if (!Object.values(v).some(Boolean) && !Object.keys(c).length && !Object.keys(s).length) return 'Preencha ao menos uma medida.';
    await save('body_assessments', { patient_id: p.id, measured_at: f.date, ...v, body_fat_method: v.body_fat_pct ? f.body_fat_method || null : null, circumferences: c, skinfolds: s, measured_by: f.measured_by, notes: f.notes }, a?.id); say('Avaliação salva');
  }
  return <FormModal title={a ? 'Editar avaliação' : 'Nova avaliação'} onClose={onClose} onSubmit={submit} wide submit="Salvar avaliação"><div className="form">
    <Field label="Data"><input type="date" max={isoDate()} {...set('date')} /></Field><Field label="Quem mediu"><select {...set('measured_by')}><option value="patient">O próprio paciente</option><option value="professional">Um profissional</option></select></Field><Field label="Peso"><NumInput unit="kg" {...set('weight_kg')} /></Field><Field label="Altura" hint={bmi ? `IMC ${num(bmi)}` : null}><NumInput unit="cm" {...set('height_cm')} /></Field><Field label="Massa muscular"><NumInput unit="kg" {...set('muscle_mass_kg')} /></Field>
    <Field label="Cintura"><NumInput unit="cm" {...set('waist_cm')} /></Field><Field label="Quadril"><NumInput unit="cm" {...set('hip_cm')} /></Field>
    <Group title="Outras circunferências" filled={Object.values(f.c).filter(Boolean).length}>{Object.entries(CIRC).map(([k, l]) => <Field key={k} label={l}><NumInput unit="cm" {...sub('c', k)} /></Field>)}</Group>
    <Group title="Dobras cutâneas" filled={Object.values(f.s).filter(Boolean).length}><p className="hint full">Precisam ser medidas por um profissional treinado, com adipômetro.</p>{Object.entries(SKINFOLDS).map(([k, l]) => <Field key={k} label={l}><NumInput unit="mm" {...sub('s', k)} /></Field>)}
    <div className="full estimate">{est && est.pct > 0 && est.pct < 75 ? <><span>{est.protocol} com Siri: <b>{num(est.pct)}%</b></span><button type="button" className="btn small" onClick={() => setF({ ...f, body_fat_pct: toInput(est.pct), body_fat_method: est.protocol })}>Usar este valor</button></> : <span>{p.sex === 'male' ? 'Com peitoral, abdominal e coxa' : 'Com tricipital, suprailíaca e coxa'}, o sistema estima o % de gordura. Precisa de sexo e nascimento no cadastro.</span>}</div></Group>
    <Field label="Gordura corporal"><NumInput unit="%" value={f.body_fat_pct} onChange={e => setF({ ...f, body_fat_pct: e.target.value, body_fat_method: f.body_fat_method.startsWith('Jackson') ? '' : f.body_fat_method })} /></Field><Field label="Método"><input {...set('body_fat_method')} placeholder="Bioimpedância, dobras…" /></Field><Field label="Observações" full><textarea rows="2" {...set('notes')} /></Field>
  </div></FormModal>;
}

const SERIES = [['weight_kg', 'Peso', 'kg'], ['imc', 'IMC', 'kg/m²'], ['waist_cm', 'Cintura', 'cm'], ['hip_cm', 'Quadril', 'cm'], ['body_fat_pct', '% gordura', '%'], ['muscle_mass_kg', 'Massa muscular', 'kg'], ...Object.entries(CIRC).map(([k, l]) => [`c.${k}`, l, 'cm'])];
const val = (a, k) => { const v = k === 'imc' ? calculateBmi(a.weight_kg, a.height_cm) : k.startsWith('c.') ? a.circumferences?.[k.slice(2)] : a[k]; return v ? Number(v) : null; };
function Measures({ p, startNew }) {
  const { remove, say, profile } = useStore(), list = useSorted('body_assessments', p, 'measured_at'), [all, setAll] = useState(false), [form, setForm] = useState(startNew ? {} : null), [del, setDel] = useState(null), [k, setK] = useState('weight_kg'), [pdf, busy] = usePdf(), [ids, setIds] = useState([null, null]);
  const avail = SERIES.filter(([s]) => list.filter(a => val(a, s)).length > 1), cur = avail.find(([s]) => s === k) || avail[0], from = list.find(a => a.id === ids[0]) || list[0], to = list.find(a => a.id === ids[1]) || list.at(-1);
  return <><div className="page-head sub"><h2>Avaliação antropométrica</h2><button className="btn" onClick={() => setForm({})}><Plus size={18} />Nova avaliação</button></div>
    <div className="linkbar ok"><span>O guia ensina o paciente a se pesar e medir em casa. Baixe o PDF e anexe na conversa.</span><button className="btn small ghost" disabled={busy} onClick={() => pdf('measureGuidePdf', { patient: p }, 'guia-de-medidas')}><FileDown size={16} />Guia em PDF</button>{measuresLink(p, profile) && <a className="btn small ghost" href={measuresLink(p, profile)} target="_blank" rel="noopener noreferrer">Pedir no WhatsApp</a>}</div>
    {!list.length && <section className="card"><Empty title="Nenhuma avaliação" text="Registre peso, circunferências e dobras para acompanhar a evolução." /></section>}
    {cur && <section className="card"><div className="page-head sub"><h2>Evolução</h2><select aria-label="Medida do gráfico" value={cur[0]} onChange={e => setK(e.target.value)}>{avail.map(([s, l]) => <option key={s} value={s}>{l}</option>)}</select></div><LineChart label={cur[1]} unit={cur[2]} points={list.filter(a => val(a, cur[0])).map(a => ({ x: a.measured_at, y: val(a, cur[0]) }))} /></section>}
    {list.length > 1 && <section className="card"><h2>Comparar avaliações</h2><div className="form compare">{[from, to].map((x, i) => <Field key={i} label={i ? 'Até' : 'De'}><select value={x.id} onChange={e => setIds(i ? [ids[0], e.target.value] : [e.target.value, ids[1]])}>{list.map(a => <option key={a.id} value={a.id}>{fmtDate(a.measured_at)}</option>)}</select></Field>)}</div>
      <table><thead><tr><th>Medida</th><th>Antes</th><th>Depois</th><th>Mudança</th></tr></thead><tbody>{SERIES.filter(([s]) => val(from, s) && val(to, s)).map(([s, l]) => { const d = val(to, s) - val(from, s); return <tr key={s}><td>{l}</td><td>{num(val(from, s))}</td><td>{num(val(to, s))}</td><td><b>{d > 0 ? '+' : ''}{num(d)}</b></td></tr>; })}</tbody></table>
      <button className="btn ghost" disabled={busy} onClick={() => pdf('evolutionPdf', { patient: p, assessments: list }, 'evolucao')}><FileDown size={17} />Relatório de evolução</button></section>}
    {[...list].reverse().slice(0, all ? undefined : 1).map(a => { const bmi = calculateBmi(a.weight_kg, a.height_cm), cls = classifyBmi(bmi, ageFrom(p.birth_date, toDate(a.measured_at))), r = waistHipRatio(a.waist_cm, a.hip_cm); return <article className="card visit" key={a.id}><header><div className="grow"><h3>{fmtDate(a.measured_at)}</h3>{a.measured_by && <small>{BY[a.measured_by]}</small>}</div><button className="icon-btn" aria-label="Gerar PDF da avaliação" disabled={busy} onClick={() => pdf('assessmentPdf', { patient: p, assessment: a }, 'avaliacao')}><FileDown size={18} /></button><button className="icon-btn" aria-label="Editar avaliação" onClick={() => setForm(a)}><Pencil size={17} /></button><button className="icon-btn" aria-label="Excluir avaliação" onClick={() => setDel(a)}><Trash2 size={17} /></button></header>
      <dl className="kv">{[['Peso', a.weight_kg && `${num(a.weight_kg)} kg`], ['IMC', bmi && <>{num(bmi)} <Tag tone={cls.tone}>{cls.label}</Tag></>], ['Cintura', a.waist_cm && `${num(a.waist_cm)} cm`], ['Quadril', a.hip_cm && `${num(a.hip_cm)} cm`], ['Cintura/quadril', r && num(r, 2)], ['Gordura', a.body_fat_pct && `${num(a.body_fat_pct)}%`], ['Massa muscular', a.muscle_mass_kg && `${num(a.muscle_mass_kg)} kg`]].filter(x => x[1]).map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>{a.notes && <p className="note pre">{a.notes}</p>}</article>; })}
    {!all && list.length > 1 && <button className="btn ghost wide-btn" onClick={() => setAll(true)}>Ver as {list.length} avaliações</button>}
    {form && <MeasureForm p={p} item={form.id ? form : null} prev={list.at(-1)} onClose={() => setForm(null)} />}
    {del && <Confirm title="Excluir esta avaliação?" text={`As medidas de ${fmtDate(del.measured_at)} saem do histórico e não dá para desfazer.`} action="Excluir avaliação" onClose={() => setDel(null)} onConfirm={async () => { await remove('body_assessments', del.id); say('Avaliação excluída'); }} />}</>;
}

const TONE = { high: 'bad', low: 'warn', ok: 'good', unknown: 'neutral' };

function Attention({ p, exams, go, latest }) {
  const list = attention(exams, p);
  if (!exams.some(e => e.results?.items?.length)) return null;
  return <section className="card attention" aria-label="Pontos de atenção"><div className="card-head"><h2>Pontos de atenção</h2>{go && <button className="inline" onClick={() => go('pacientes', p.id, 'exames')}>Ver exames</button>}</div>
    {list.length ? <ul className="list">{list.map(i => <li key={i.name + i.unit}><span className="grow"><b>{i.name}: {num(i.value, 2)} {i.unit}</b><small>{i.text}</small><small>{fmtDate(i.date)}{i.prev ? `. Antes: ${num(i.prev.value, 2)} em ${fmtDate(i.prev.date)}` : ''}</small></span><Tag tone={TONE[i.status]}>{STATUS[i.status]}</Tag></li>)}</ul> : <p className="hint">Nenhum resultado fora da faixa entre os que têm referência.</p>}
    {latest && <p className="hint">Mostra o resultado mais recente de cada exame. É um apoio à leitura, não um diagnóstico: a interpretação é da nutricionista, e alterações importantes pedem avaliação médica.</p>}</section>;
}

function ExamForm({ p, item: e, onClose }) {
  const { save, say, db } = useStore(), row = () => ({ k: Math.random(), name: '', value: '', unit: '', ref: '' });
  const [f, setF] = useState({ title: e?.title || 'Exames laboratoriais', exam_date: e?.exam_date || isoDate(), notes: e?.notes || '' }), [rows, setRows] = useState(e?.results?.items?.length ? e.results.items.map(i => ({ ...i, k: Math.random(), value: toInput(i.value) })) : [row()]), [file, setFile] = useState(null), [read, setRead] = useState(null), turn = useRef(0);
  const set = k => ({ value: f[k], onChange: x => setF({ ...f, [k]: x.target.value }) }), up = (i, patch) => setRows(rows.map((r, j) => j === i ? { ...r, ...patch } : r));
  async function choose(chosen) {
    const mine = ++turn.current; setFile(chosen); setRead(null);
    if (!chosen) return;
    const bad = checkFile(chosen); if (bad) { setRead({ tone: 'warn', text: bad }); return; }
    if (chosen.type !== 'application/pdf') { setRead({ tone: 'warn', text: 'Foto anexada. O sistema só lê sozinho exames em PDF; digite os resultados abaixo para ver os pontos de atenção.' }); return; }
    setRead({ tone: 'busy', text: 'Lendo o exame…' });
    try {
      const [{ readPdfLines }, { parseReport }] = await Promise.all([import('../lib/readPdf'), import('../lib/exams')]);
      const { items, date } = parseReport(await readPdfLines(chosen));
      if (mine !== turn.current) return;
      if (!items.length) { setRead({ tone: 'warn', text: 'Não consegui ler os resultados deste PDF. Pode ser um exame escaneado ou em um formato diferente. Digite os resultados abaixo.' }); return; }
      setRows(old => { const kept = old.filter(r => (r.name.trim() || r.value !== '') && !items.some(i => i.name === r.name)); return [...items.map(i => ({ ...i, k: Math.random(), value: toInput(i.value), read: true })), ...kept]; });
      if (date && date <= isoDate()) setF(o => ({ ...o, exam_date: date }));
      setRead({ tone: 'good', text: `${items.length === 1 ? '1 resultado lido' : `${items.length} resultados lidos`}. Confira cada um com o exame antes de salvar${date ? '' : ', e ajuste a data'}. Exames que o sistema não conhece precisam ser digitados.` });
    } catch (err) { console.error(err); if (mine === turn.current) setRead({ tone: 'warn', text: 'Não foi possível abrir este PDF. Ele pode ter senha. Digite os resultados abaixo.' }); }
  }
  async function submit() {
    if (read?.tone === 'busy') return 'Aguarde a leitura do exame terminar.';
    if (!f.title.trim()) return 'Dê um nome ao exame.'; if (!f.exam_date || f.exam_date > isoDate()) return 'Confira a data do exame.';
    const used = rows.filter(r => r.name.trim() || r.value !== ''); if (used.some(r => !r.name.trim() || parseNum(r.value) == null)) return 'Cada resultado precisa de nome e valor numérico.';
    if (!used.length && !file && !e?.file_path && !f.notes.trim()) return 'Informe um resultado, uma observação ou anexe o arquivo.';
    if (file) { const bad = checkFile(file); if (bad) return bad; }
    const path = file ? await db.upload(p.id, file) : e?.file_path || null;
    try { await save('exams', { patient_id: p.id, ...f, title: f.title.trim(), file_path: path, results: { items: used.map(({ name, value, unit, ref }) => ({ name: name.trim(), value: parseNum(value), unit, ref })) } }, e?.id); }
    catch (err) { if (file) await db.removeFiles([path]).catch(() => {}); throw err; }
    if (file && e?.file_path) await db.removeFiles([e.file_path]).catch(() => {}); say('Exame salvo');
  }
  return <FormModal title={e ? 'Editar exame' : 'Novo exame'} onClose={onClose} onSubmit={submit} wide submit="Salvar exame">
    <div className="upload"><Field label={e?.file_path ? 'Trocar arquivo' : 'Enviar o exame'} hint="PDF do laboratório ou foto, até 10 MB. O PDF é lido aqui mesmo, no aparelho."><input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={x => choose(x.target.files[0] || null)} /></Field>{read && <p className={`readmsg ${read.tone}`} role="status">{read.text}</p>}</div>
    <div className="form"><Field label="Nome"><input {...set('title')} /></Field><Field label="Data do exame"><input type="date" max={isoDate()} {...set('exam_date')} /></Field></div>
    <h3>Resultados</h3><datalist id="exam-names">{MARKERS.map(m => <option key={m.name} value={m.name} />)}</datalist>
    {rows.map((r, i) => { const ev = r.name.trim() && parseNum(r.value) != null ? evaluate(r, p, f.exam_date) : null; return <div className="exam-item" key={r.k}><div className="exam-row"><input aria-label="Exame" list="exam-names" placeholder="Exame" value={r.name} onChange={x => { const u = MARKERS.find(m => m.name === x.target.value)?.unit; up(i, { name: x.target.value, ...(u ? { unit: u } : {}) }); }} /><input aria-label="Valor" inputMode="decimal" placeholder="Valor" value={r.value} onChange={x => up(i, { value: x.target.value })} /><input aria-label="Unidade" placeholder="Unidade" value={r.unit} onChange={x => up(i, { unit: x.target.value })} /><input aria-label="Referência do laboratório" placeholder="Referência, ex.: 70 a 99" value={r.ref} onChange={x => up(i, { ref: x.target.value })} /><button type="button" className="icon-btn" aria-label="Remover resultado" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={17} /></button></div>
      {ev && <p className="verdict"><Tag tone={TONE[ev.status]}>{STATUS[ev.status]}</Tag><small>{r.many && !r.ref ? 'O exame traz mais de uma faixa. Digite a que vale para este paciente. ' : ''}{ev.text}</small></p>}</div>; })}
    <button type="button" className="btn small ghost" onClick={() => setRows([...rows, row()])}><Plus size={16} />Resultado</button>
    <div className="form"><Field label="Observações" full><textarea rows="2" {...set('notes')} /></Field></div></FormModal>;
}
function Exams({ p }) {
  const { remove, say, db } = useStore(), list = useSorted('exams', p, 'exam_date'), [form, setForm] = useState(null), [del, setDel] = useState(null), [pick, setPick] = useState('');
  const pts = {}; list.forEach(e => (e.results?.items || []).forEach(i => { if (e.exam_date) (pts[`${i.name}|${i.unit || ''}`] ||= []).push({ x: e.exam_date, y: Number(i.value) }); }));
  const names = Object.keys(pts).filter(n => pts[n].length > 1), cur = names.includes(pick) ? pick : names[0];
  async function open(e) {
    const win = window.open('', '_blank'); // aberto no toque, senão o celular bloqueia
    try { const url = await db.fileUrl(e.file_path); if (win) { win.opener = null; win.location = url; } else location.assign(url); } catch (err) { console.error(err); win?.close(); say('Não foi possível abrir o arquivo'); }
  }
  return <><div className="page-head sub"><h2>Exames laboratoriais</h2><button className="btn" onClick={() => setForm({})}><Plus size={18} />Enviar exame</button></div>
    <Attention p={p} exams={list} latest />
    {cur && <section className="card"><div className="page-head sub"><h2>Ao longo do tempo</h2><select aria-label="Exame do gráfico" value={cur} onChange={e => setPick(e.target.value)}>{names.map(n => <option key={n} value={n}>{n.split('|')[0]}</option>)}</select></div><LineChart label={cur.split('|')[0]} unit={cur.split('|')[1]} points={pts[cur]} /></section>}
    {list.length ? [...list].reverse().map(e => <article className="card visit" key={e.id}><header><div className="grow"><h3>{e.title}</h3><small>{fmtDate(e.exam_date)}</small></div>{e.file_path && <button className="btn small ghost" onClick={() => open(e)}><FileText size={16} />Abrir</button>}<button className="icon-btn" aria-label="Editar exame" onClick={() => setForm(e)}><Pencil size={17} /></button><button className="icon-btn" aria-label="Excluir exame" onClick={() => setDel(e)}><Trash2 size={17} /></button></header>
      {e.results?.items?.length > 0 && <table><thead><tr><th>Exame</th><th>Resultado</th><th>Situação</th></tr></thead><tbody>{e.results.items.map((i, n) => { const ev = evaluate(i, p, e.exam_date); return <tr key={n}><td>{i.name}</td><td><b>{num(i.value, 2)}</b> {i.unit}{i.ref && <small className="refline">Ref. {i.ref}</small>}</td><td><Tag tone={TONE[ev.status]}>{STATUS[ev.status]}</Tag></td></tr>; })}</tbody></table>}{e.notes && <p className="note pre">{e.notes}</p>}</article>) : <section className="card"><Empty title="Nenhum exame" text="Envie o PDF do laboratório: o sistema lê os resultados e mostra os pontos de atenção." /></section>}
    {form && <ExamForm p={p} item={form.id ? form : null} onClose={() => setForm(null)} />}
    {del && <Confirm title="Excluir este exame?" text="Os resultados e o arquivo anexado são apagados e não dá para desfazer." action="Excluir exame" onClose={() => setDel(null)} onConfirm={async () => { if (del.file_path) await db.removeFiles([del.file_path]); await remove('exams', del.id); say('Exame excluído'); }} />}</>;
}

function Calcs({ p, go }) {
  const { remove, say, data } = useStore(), list = useSorted('energy_calculations', p, 'created_at').reverse(), [del, setDel] = useState(null), { calc, meal } = patientPlans(data, p.id);
  return <><div className="page-head sub"><h2>Plano nutricional</h2></div>
    {calc && <div className="linkbar ok"><span>Metas em vigor: <b>{num(calc.results.vet, 0)} kcal</b> por dia, de {fmtDate(calc.calculated_at)}.</span><button className="btn small" onClick={() => go('pacientes', p.id, meal ? 'planos' : 'planos-novo')}>{meal ? 'Ver plano alimentar' : 'Montar plano alimentar'}</button></div>}<Calculator patientId={p.id} go={go} embedded />
    {list.length > 0 && <section className="card"><h2>Histórico de metas</h2><ul className="list">{list.map(c => <li key={c.id}><span className="grow"><b>{fmtDate(c.calculated_at)}: VET {num(c.results.vet, 0)} kcal</b><small>GEB {num(c.results.geb, 0)} · GET {num(c.results.get, 0)} · P {c.results.macros.p} g · C {c.results.macros.c} g · G {c.results.macros.f} g</small></span><button className="icon-btn" aria-label="Excluir cálculo" onClick={() => setDel(c)}><Trash2 size={17} /></button></li>)}</ul><p className="hint">O registro mais recente é o plano nutricional em vigor.</p></section>}
    {del && <Confirm title="Excluir este cálculo?" text="Ele sai do prontuário e não dá para desfazer." action="Excluir cálculo" onClose={() => setDel(null)} onConfirm={async () => { await remove('energy_calculations', del.id); say('Cálculo excluído'); }} />}</>;
}

function Plans({ p, startNew, go }) {
  const { data } = useStore(), list = useSorted('meal_plans', p, 'created_at').reverse(), [open, setOpen] = useState(() => startNew ? newPlan(data, p.id) : null), [copy, setCopy] = useState(false);
  if (open) return <PlanEditor plan={open} patient={p} go={go} onBack={() => setOpen(null)} />;
  const others = data.meal_plans.filter(m => m.patient_id !== p.id), models = data.library.filter(x => x.kind === 'plan');
  const fromModel = x => setOpen({ ...newPlan(data, p.id), title: x.title, ...JSON.parse(JSON.stringify(x.data)) });
  const dup = m => setOpen({ ...JSON.parse(JSON.stringify(m)), id: undefined, created_at: undefined, updated_at: undefined, patient_id: p.id, title: m.patient_id === p.id ? `${m.title} (cópia)` : m.title, status: 'draft', start_date: isoDate(), end_date: null, ...(m.patient_id !== p.id ? { energy_kcal: newPlan(data, p.id).energy_kcal, macro_targets: newPlan(data, p.id).macro_targets } : {}) });
  return <><div className="page-head sub"><h2>Planos alimentares</h2><button className="btn" onClick={() => setOpen(newPlan(data, p.id))}><Plus size={18} />Novo plano</button></div>
    {list.length ? <section className="card flush"><ul className="rows with-act">{list.map(m => <li key={m.id}><button onClick={() => setOpen(m)}><span className="grow"><b>{m.title}</b><small>{num(planDay(m).kcal, 0)} kcal · {m.meals.length} refeições{m.start_date ? ` · desde ${fmtDate(m.start_date)}` : ''}</small></span><Tag tone={m.status === 'active' ? 'good' : 'neutral'}>{{ active: 'Em uso', draft: 'Rascunho', archived: 'Arquivado' }[m.status]}</Tag></button><button className="icon-btn" aria-label={`Duplicar ${m.title}`} onClick={() => dup(m)}><Copy size={17} /></button></li>)}</ul></section> : <section className="card"><Empty title="Nenhum plano ainda" text="O plano novo já vem com cinco refeições para preencher." /></section>}
    {models.length > 0 && <section className="card flush"><h2 className="pad">Começar de um modelo</h2><ul className="rows">{models.map(x => <li key={x.id}><button onClick={() => fromModel(x)}><span className="grow"><b>{x.title}</b><small>{num(planDay(x.data).kcal, 0)} kcal por dia</small></span><Plus size={18} /></button></li>)}</ul></section>}
    {others.length > 0 && <><button className="btn ghost" onClick={() => setCopy(!copy)} aria-expanded={copy}><Copy size={17} />Partir do plano de outro paciente</button>{copy && <section className="card flush"><ul className="rows">{others.map(m => <li key={m.id}><button onClick={() => dup(m)}><span className="grow"><b>{m.title}</b><small>{data.patients.find(x => x.id === m.patient_id)?.full_name} · {num(planDay(m).kcal, 0)} kcal</small></span></button></li>)}</ul></section>}</>}</>;
}

function Documents({ p, go }) {
  const { data } = useStore(), [shop, setShop] = useState(null), texts = data.library.filter(x => x.kind === 'guidance'), [pdf, busy] = usePdf(), [g, setG] = useState({ title: 'Orientações nutricionais', text: '' }), of = t => ofPatient(data[t], p.id), as = of('body_assessments').sort(byDate('measured_at')), plans = of('meal_plans').sort(byDate('created_at')).reverse();
  const docs = [['Relatório nutricional', 'Resumo clínico, medidas, cálculos e exames', () => pdf('reportPdf', { patient: p, consultations: of('consultations'), assessments: as, exams: of('exams'), calcs: of('energy_calculations') }, 'relatorio'), true], ['Avaliação antropométrica', as.length ? `Última, de ${fmtDate(as.at(-1).measured_at)}` : 'Precisa de uma avaliação', () => pdf('assessmentPdf', { patient: p, assessment: as.at(-1) }, 'avaliacao'), as.length], ['Relatório de evolução', as.length > 1 ? `Gráficos de ${as.length} avaliações` : 'Precisa de duas avaliações', () => pdf('evolutionPdf', { patient: p, assessments: as }, 'evolucao'), as.length > 1],
    ['Termo de consentimento', p.consent_at ? `Aceito em ${fmtDate(p.consent_at)}` : 'Atendimento on-line e uso dos dados', () => pdf('tclePdf', { patient: p }, 'termo-de-consentimento'), true],
    ['Guia de medidas em casa', 'Como se pesar e medir, com desenho', () => pdf('measureGuidePdf', { patient: p }, 'guia-de-medidas'), true],
    ...plans.filter(m => m.status !== 'archived').map(m => [`Plano: ${m.title}`, 'Versão para entregar ao paciente', () => pdf('mealPlanPdf', { patient: p, plan: m }, 'plano-alimentar'), true]),
    ...plans.filter(m => m.status === 'active').map(m => ['Lista de compras', 'Somada a partir do plano em uso', () => setShop(m), true])];
  return <><div className="page-head sub"><h2>Documentos em PDF</h2></div><section className="card flush"><ul className="rows">{docs.map(([t, s, fn, ok]) => <li key={t}><button disabled={!ok || busy} onClick={fn}><span className="grow"><b>{t}</b><small>{s}</small></span><FileDown size={19} /></button></li>)}</ul></section>
    <section className="card"><h2>Orientações por escrito</h2><div className="form"><Field label="Usar um modelo" full hint={texts.length ? null : 'Guarde seus textos em Modelos para reaproveitar aqui.'}><select value="" onChange={e => { const x = texts.find(y => y.id === e.target.value); if (x) setG({ title: x.title, text: x.data.text }); }}><option value="">Escrever do zero</option>{texts.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field><Field label="Título" full><input value={g.title} onChange={e => setG({ ...g, title: e.target.value })} /></Field><Field label="Texto" full><textarea rows="6" value={g.text} onChange={e => setG({ ...g, text: e.target.value })} /></Field></div><button className="btn" disabled={busy || !g.text.trim()} onClick={() => pdf('guidancePdf', { patient: p, ...g }, 'orientacoes')}><FileDown size={18} />Gerar PDF</button><p className="hint">Seu nome e CRN saem no topo de cada PDF. <button className="inline" onClick={() => go('ajustes')}>Conferir dados</button></p></section>{shop && <ShoppingModal plan={shop} patient={p} onClose={() => setShop(null)} />}</>;
}
