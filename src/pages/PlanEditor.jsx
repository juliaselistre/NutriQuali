import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ChevronUp, FileDown, Plus, Repeat2, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { Confirm, Empty, Field, FormModal, MacroBar, MacroList, Modal, NumInput, Plate } from '../components/ui';
import SwapModal from '../components/SwapModal';
import { foodAlert, swapGrams } from '../lib/swaps';
import { FoodSearch } from './Foods';
import { per100, searchFoods, TACO_SOURCE } from '../lib/taco';
import { itemTotals, mealTotals, planTotals } from '../lib/nutrition';
import { isoDate, num, parseNum, toInput } from '../lib/format';
import { guard } from '../lib/guard';
import { patientPlans, targetsFrom } from '../lib/plans';
import { usePdf } from '../lib/usePdf';

const uid = () => Math.random().toString(36).slice(2, 10);
const MEALS = [['Café da manhã', '07:30'], ['Lanche da manhã', '10:00'], ['Almoço', '12:30'], ['Lanche da tarde', '16:00'], ['Jantar', '19:30']];
export function newPlan(data, patientId) {
  return { patient_id: patientId, title: 'Plano alimentar', status: 'draft', start_date: isoDate(), end_date: null, ...targetsFrom(patientPlans(data, patientId).calc), guidance: '', meals: MEALS.map(([name, time]) => ({ id: uid(), name, time, notes: '', items: [] })) };
}

function AddFood({ onAdd, onClose, patient, manualOnly }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [food, setFood] = useState(null), [manual, setManual] = useState(manualOnly ? { name: '', kcal: '', p: '', c: '', f: '', fiber: '' } : null), [g, setG] = useState('100'), [measure, setMeasure] = useState('');
  const list = useMemo(() => searchFoods(q, cat), [q, cat]);
  if (food || manual) {
    const base = food ? per100(food) : Object.fromEntries(['kcal', 'p', 'c', 'f', 'fiber'].map(k => [k, parseNum(manual[k])]));
    const t = itemTotals({ grams: parseNum(g) || 0, per100: base });
    return <FormModal title={food ? food.name : 'Alimento fora da TACO'} onClose={onClose} submit="Adicionar" extra={<button type="button" className="btn ghost" onClick={() => { if (manualOnly) return onClose(); setFood(null); setManual(null); }}><ArrowLeft size={16} />Voltar</button>} onSubmit={() => {
      const grams = parseNum(g); if (!(grams > 0)) return 'Informe a quantidade em gramas.';
      if (manual && !manual.name.trim()) return 'Informe o nome do alimento.';
      if (manual && !(base.kcal >= 0 && manual.kcal !== '')) return 'Informe as calorias por 100 g.';
      onAdd({ id: uid(), foodId: food?.id ?? null, name: food?.name ?? manual.name.trim(), grams, measure: measure.trim(), per100: base });
    }}><div className="form">
      {manual && <><Field label="Nome" full><input value={manual.name} onChange={e => setManual({ ...manual, name: e.target.value })} /></Field>{[['kcal', 'Energia por 100 g', 'kcal'], ['p', 'Proteínas por 100 g', 'g'], ['c', 'Carboidratos por 100 g', 'g'], ['f', 'Gorduras por 100 g', 'g'], ['fiber', 'Fibras por 100 g', 'g']].map(([k, l, u]) => <Field key={k} label={l}><NumInput unit={u} value={manual[k]} onChange={e => setManual({ ...manual, [k]: e.target.value })} /></Field>)}</>}
      <Field label="Quantidade"><NumInput unit="g" value={g} onChange={e => setG(e.target.value)} /></Field><Field label="Medida caseira" hint="Ex.: 2 colheres de sopa"><input value={measure} onChange={e => setMeasure(e.target.value)} /></Field></div>
      <p className="sumline"><b>{num(t.kcal, 0)} kcal</b> · P {num(t.p)} g · C {num(t.c)} g · G {num(t.f)} g</p></FormModal>;
  }
  return <Modal title="Adicionar alimento" onClose={onClose} wide><div className="modal-body"><FoodSearch q={q} setQ={setQ} cat={cat} setCat={setCat} />
    <ul className="rows pick">{list.slice(0, 40).map(f => <li key={f.id}><button disabled={!f.hasData} onClick={() => setFood(f)}><span className="grow"><b>{f.name}</b><small>{f.hasData ? `${num(f.kcal, 0)} kcal por 100 g` : 'Sem composição na TACO'}</small>{foodAlert(f, patient) && <small className="warn">Confira: pode ir contra a alergia ou restrição</small>}</span><Plus size={18} /></button></li>)}</ul>
    {!list.length && <Empty title="Não encontrado na TACO" />}<button className="btn ghost wide-btn" onClick={() => setManual({ name: q, kcal: '', p: '', c: '', f: '', fiber: '' })}>Cadastrar alimento fora da TACO</button></div></Modal>;
}

export default function PlanEditor({ plan, patient, onBack, go }) {
  const { save, remove, say, data } = useStore(), [p, setP] = useState(() => JSON.parse(JSON.stringify(plan))), [id, setId] = useState(plan.id), [dirty, setDirty] = useState(!plan.id), [adding, setAdding] = useState(null), [swap, setSwap] = useState(null), [ask, setAsk] = useState(null), [busy, setBusy] = useState(false), [pdf, making] = usePdf(), [nutri, setNutri] = useState(false);
  const [open, setOpen] = useState(() => new Set(plan.meals.slice(0, plan.id ? 0 : 1).map(m => m.id))), toggle = mid => setOpen(o => { const n = new Set(o); if (!n.delete(mid)) n.add(mid); return n; });
  const [target, setTarget] = useState(toInput(plan.energy_kcal));
  const { calc } = patientPlans(data, patient.id), linked = calc && p.macro_targets?.calc_id === calc.id;
  const edit = patch => { setP(o => ({ ...o, ...patch })); setDirty(true); };
  const meal = (mid, fn) => { setP(o => ({ ...o, meals: o.meals.map(m => m.id === mid ? fn(m) : m) })); setDirty(true); };
  const move = (i, d) => { const m = [...p.meals]; [m[i], m[i + d]] = [m[i + d], m[i]]; edit({ meals: m }); };
  useEffect(() => { guard.dirty = dirty; return () => { guard.dirty = false; }; }, [dirty]);
  useEffect(() => { if (!dirty) return; const h = e => e.preventDefault(); addEventListener('beforeunload', h); return () => removeEventListener('beforeunload', h); }, [dirty]);
  const swapItem = swap && p.meals.find(m => m.id === swap.meal)?.items.find(i => i.id === swap.item);
  const setSubs = fn => meal(swap.meal, m => ({ ...m, items: m.items.map(i => i.id === swap.item ? { ...i, subs: fn(i) } : i) }));
  const t = planTotals(p.meals), goal = parseNum(target), diff = goal ? t.kcal - goal : null;
  async function store() {
    if (!p.title.trim()) return say('Dê um nome ao plano');
    setBusy(true);
    try { const { id: _i, created_at, updated_at, owner_id, ...row } = p; const r = await save('meal_plans', { ...row, start_date: row.start_date || null, end_date: row.end_date || null, energy_kcal: goal }, id); setId(r.id); setDirty(false);
      const old = r.status === 'active' ? data.meal_plans.filter(m => m.patient_id === patient.id && m.id !== r.id && m.status === 'active') : [];
      for (const m of old) await save('meal_plans', { status: 'archived' }, m.id);
      say(old.length ? 'Plano salvo e em uso. O anterior foi arquivado' : 'Plano salvo'); }
    catch (e) { console.error(e); say('Não foi possível salvar. O plano continua aberto aqui.'); }
    setBusy(false);
  }
  return <div className="editor">
    <div className="page-head"><button className="btn ghost" onClick={() => dirty ? setAsk('leave') : onBack()}><ArrowLeft size={18} />Planos</button><span className="grow" /><button className="btn wide-only" disabled={busy || !dirty} onClick={store}>{busy ? 'Salvando…' : dirty ? 'Salvar plano' : 'Salvo'}</button></div>
    {patient.restrictions && <p className="alert"><b>Restrição:</b> {patient.restrictions}</p>}
    {!calc ? <div className="linkbar"><span>Este paciente ainda não tem plano nutricional, então o cardápio está sem metas.</span><button className="btn small" onClick={() => go('pacientes', patient.id, 'calculos')}>Definir metas</button></div>
      : linked ? <p className="linkbar ok">Ligado ao plano nutricional: {num(calc.results.vet, 0)} kcal, com {num(calc.inputs.p)}% de proteínas, {num(calc.inputs.c)}% de carboidratos e {num(calc.inputs.f)}% de gorduras.</p>
      : <div className="linkbar"><span>O plano nutricional atual é de {num(calc.results.vet, 0)} kcal, e este cardápio usa outras metas.</span><button className="btn small" onClick={() => { edit({ macro_targets: targetsFrom(calc).macro_targets }); setTarget(toInput(calc.results.vet)); }}>Usar metas atuais</button></div>}
    <div className="plan-grid"><div>
      <section className="card"><div className="form"><Field label="Nome do plano" full><input value={p.title} onChange={e => edit({ title: e.target.value })} /></Field><Field label="Início"><input type="date" value={p.start_date || ''} onChange={e => edit({ start_date: e.target.value })} /></Field><Field label="Fim"><input type="date" value={p.end_date || ''} onChange={e => edit({ end_date: e.target.value })} /></Field><Field label="Meta de energia"><NumInput unit="kcal" value={target} onChange={e => { setTarget(e.target.value); setDirty(true); }} /></Field><Field label="Situação"><select value={p.status} onChange={e => edit({ status: e.target.value })}><option value="draft">Rascunho</option><option value="active">Em uso</option><option value="archived">Arquivado</option></select></Field></div></section>
      {p.meals.map((m, i) => !open.has(m.id) ? <button className="card meal-row" key={m.id} aria-expanded="false" onClick={() => toggle(m.id)}><span className="when"><b>{m.time ? m.time.replace(':', 'h') : ''}</b></span><span className="grow"><b>{m.name}</b><small>{m.items.length ? m.items.map(x => x.name.split(',')[0]).join(', ') : 'Toque para montar'}</small></span><strong>{num(mealTotals(m).kcal, 0)} kcal</strong><ChevronDown size={20} /></button> : <section className="card meal" key={m.id}><header><input type="time" aria-label="Horário" value={m.time} onChange={e => meal(m.id, x => ({ ...x, time: e.target.value }))} /><input className="meal-name" aria-label="Nome da refeição" value={m.name} onChange={e => meal(m.id, x => ({ ...x, name: e.target.value }))} /><b>{num(mealTotals(m).kcal, 0)} kcal</b>
        <span className="acts"><button className="icon-btn" disabled={!i} onClick={() => move(i, -1)} aria-label={`Subir ${m.name}`}><ArrowUp size={18} /></button><button className="icon-btn" disabled={i === p.meals.length - 1} onClick={() => move(i, 1)} aria-label={`Descer ${m.name}`}><ArrowDown size={18} /></button><button className="icon-btn" onClick={() => m.items.length ? setAsk(m) : edit({ meals: p.meals.filter(x => x.id !== m.id) })} aria-label={`Excluir ${m.name}`}><Trash2 size={18} /></button><button className="icon-btn" aria-expanded="true" onClick={() => toggle(m.id)} aria-label={`Recolher ${m.name}`}><ChevronUp size={20} /></button></span></header>
        <ul className="items">{m.items.map(it => <li key={it.id}><span className="grow"><b>{it.name}</b><small>{num(itemTotals(it).kcal, 0)} kcal</small></span><input className="measure" aria-label={`Medida caseira de ${it.name}`} placeholder="Medida caseira" value={it.measure || ''} onChange={e => meal(m.id, x => ({ ...x, items: x.items.map(y => y.id === it.id ? { ...y, measure: e.target.value } : y) }))} /><GramInput item={it} onChange={g => meal(m.id, x => ({ ...x, items: x.items.map(y => y.id === it.id ? { ...y, grams: g } : y) }))} /><button className="icon-btn" aria-label={`Remover ${it.name}`} onClick={() => meal(m.id, x => ({ ...x, items: x.items.filter(y => y.id !== it.id) }))}><Trash2 size={17} /></button>
          <button className="swapline" onClick={() => setSwap({ meal: m.id, item: it.id })}><Repeat2 size={16} />{it.subs?.length ? <span><b>ou</b> {it.subs.map(s => `${s.name.split(',').slice(0, 2).join(',')} ${num(swapGrams(it, s))} g`).join(' · ')}</span> : <span>Adicionar trocas</span>}</button></li>)}</ul>
        <button className="btn small ghost" onClick={() => setAdding(m.id)}><Plus size={16} />Alimento</button>
        <textarea rows="1" aria-label={`Observações de ${m.name}`} placeholder="Observações da refeição" value={m.notes || ''} onChange={e => meal(m.id, x => ({ ...x, notes: e.target.value }))} /></section>)}
      <button className="btn ghost wide-btn" onClick={() => { const nid = uid(); edit({ meals: [...p.meals, { id: nid, name: 'Nova refeição', time: '', notes: '', items: [] }] }); toggle(nid); }}><Plus size={18} />Refeição</button>
      <section className="card"><Field label="Orientações para o paciente" full><textarea rows="4" value={p.guidance || ''} onChange={e => edit({ guidance: e.target.value })} /></Field></section>
    </div>
    <aside className="card result sticky"><Plate totals={t} target={goal} size={190} /><MacroList totals={t} />
      <dl className="kv"><div><dt>Fibras</dt><dd>{num(t.fiber, 0)} g</dd></div>{diff != null && <div><dt>Diferença da meta</dt><dd>{diff > 0 ? '+' : ''}{num(diff, 0)} kcal</dd></div>}{p.macro_targets?.p != null && <div><dt>Meta P / C / G</dt><dd>{num(p.macro_targets.p)} / {num(p.macro_targets.c)} / {num(p.macro_targets.f)}%</dd></div>}</dl>
      <label className="check"><input type="checkbox" checked={nutri} onChange={e => setNutri(e.target.checked)} />Mostrar calorias e macros no PDF</label>
      <button className="btn wide-btn" disabled={making} onClick={() => pdf('mealPlanPdf', { plan: p, patient, showNutrition: nutri }, 'plano-alimentar')}><FileDown size={18} />{making ? 'Gerando…' : 'Plano em PDF'}</button>
      {id && <button className="btn ghost wide-btn" onClick={() => setAsk('delete')}>Excluir plano</button>}<p className="hint">Composição: {TACO_SOURCE.split('.')[0]}.</p></aside></div>
    <div className="dock"><div className="grow"><p><b>{num(t.kcal, 0)}</b> {goal ? `de ${num(goal, 0)} kcal` : 'kcal'}</p><MacroBar totals={t} /></div><button className="btn" disabled={busy || !dirty} onClick={store}>{busy ? 'Salvando…' : dirty ? 'Salvar plano' : 'Salvo'}</button></div>
    {adding && <AddFood patient={patient} onClose={() => setAdding(null)} onAdd={it => meal(adding, m => ({ ...m, items: [...m.items, it] }))} />}
    {swapItem && !swap.manual && <SwapModal item={swapItem} patient={patient} onChange={subs => setSubs(() => subs)} onManual={() => setSwap({ ...swap, manual: true })} onClose={() => setSwap(null)} />}
    {swapItem && swap.manual && <AddFood manualOnly onClose={() => setSwap({ ...swap, manual: false })} onAdd={n => setSubs(i => [...(i.subs || []), { id: n.id, foodId: null, name: n.name, measure: n.measure, ratio: n.grams / i.grams, per100: n.per100 }])} />}
    {ask === 'leave' && <Confirm title="Sair sem salvar?" text="As mudanças deste plano ainda não foram salvas." action="Sair sem salvar" onClose={() => setAsk(null)} onConfirm={async () => onBack()} />}
    {ask === 'delete' && <Confirm title="Excluir este plano?" text="O plano some do prontuário e não dá para desfazer." action="Excluir plano" onClose={() => setAsk(null)} onConfirm={async () => { await remove('meal_plans', id); say('Plano excluído'); onBack(); }} />}
    {ask?.id && <Confirm title={`Excluir ${ask.name}?`} text="Os alimentos desta refeição também saem do plano." action="Excluir refeição" onClose={() => setAsk(null)} onConfirm={async () => edit({ meals: p.meals.filter(x => x.id !== ask.id) })} />}
  </div>;
}
function GramInput({ item, onChange }) {
  const [v, setV] = useState(toInput(item.grams));
  return <span className="with-unit grams"><input inputMode="decimal" aria-label={`Gramas de ${item.name}`} value={v} onChange={e => { setV(e.target.value); onChange(Math.max(0, parseNum(e.target.value) || 0)); }} /><i>g</i></span>;
}
