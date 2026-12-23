import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ChevronUp, FileDown, Plus, Repeat2, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { Confirm, Empty, Field, MacroBar, MacroList, Modal, NumInput, Plate } from '../components/ui';
import SwapModal from '../components/SwapModal';
import { swapGrams } from '../lib/swaps';
import AddFood from '../components/AddFood';
import ShoppingModal from '../components/ShoppingModal';
import { assignDay, DAYS, daysLabel, mealsOf, menusOf } from '../lib/menus';
import { TACO_SOURCE } from '../lib/taco';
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

export default function PlanEditor({ plan, patient, onBack, go }) {
  const { save, remove, say, data } = useStore(), [p, setP] = useState(() => JSON.parse(JSON.stringify(plan))), [id, setId] = useState(plan.id), [dirty, setDirty] = useState(!plan.id), [adding, setAdding] = useState(null), [swap, setSwap] = useState(null), [ask, setAsk] = useState(null), [menu, setMenu] = useState(menusOf(plan)[0].id), [shop, setShop] = useState(false), [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [pdf, making] = usePdf(), [nutri, setNutri] = useState(false);
  const [open, setOpen] = useState(() => new Set(plan.meals.slice(0, plan.id ? 0 : 1).map(m => m.id))), toggle = mid => setOpen(o => { const n = new Set(o); if (!n.delete(mid)) n.add(mid); return n; });
  const [target, setTarget] = useState(toInput(plan.energy_kcal));
  const { calc } = patientPlans(data, patient.id), linked = calc && p.macro_targets?.calc_id === calc.id;
  const edit = patch => { setP(o => ({ ...o, ...patch })); setDirty(true); };
  const meal = (mid, fn) => { setP(o => ({ ...o, meals: o.meals.map(m => m.id === mid ? fn(m) : m) })); setDirty(true); };
  const menus = menusOf(p), cur = menus.find(m => m.id === menu) || menus[0], shown = mealsOf(p, cur.id), saved = data.library.filter(x => x.kind === 'meal');
  const move = (i, d) => { const m = [...p.meals], a = m.indexOf(shown[i]), b = m.indexOf(shown[i + d]); [m[a], m[b]] = [m[b], m[a]]; edit({ meals: m }); };
  const copyMeals = (list, into) => list.map(m => ({ ...JSON.parse(JSON.stringify(m)), id: uid(), menu: into }));
  function addMenu() {
    const nid = uid(), base = [...menus, { id: nid, days: [] }], next = menus[0].days.includes(6) && menus[0].days.length > 2 ? [0, 6].filter(d => menus[0].days.includes(d)).reduce((m, d) => assignDay(m, nid, d), base) : base;
    edit({ menus: next, meals: [...p.meals.map(m => m.menu ? m : { ...m, menu: menus[0].id }), ...copyMeals(shown, nid)] }); setMenu(nid); setOpen(new Set());
  }
  function dropMenu() {
    const rest = menus.filter(m => m.id !== cur.id); edit({ menus: rest.map((m, i) => i ? m : { ...m, days: [...new Set([...m.days, ...cur.days])].sort() }), meals: p.meals.filter(m => (m.menu || menus[0].id) !== cur.id).map(m => ({ ...m, menu: m.menu || menus[0].id })) }); setMenu(rest[0].id);
  }
  async function template(kind, title, body) { try { await save('library', { kind, title, data: body }); say(kind === 'meal' ? 'Refeição guardada nos modelos' : 'Plano guardado nos modelos'); } catch (e) { console.error(e); say('Não foi possível guardar o modelo'); } }
  useEffect(() => { guard.dirty = dirty; return () => { guard.dirty = false; }; }, [dirty]);
  useEffect(() => { if (!dirty) return; const h = e => e.preventDefault(); addEventListener('beforeunload', h); return () => removeEventListener('beforeunload', h); }, [dirty]);
  const swapItem = swap && p.meals.find(m => m.id === swap.meal)?.items.find(i => i.id === swap.item);
  const setSubs = fn => meal(swap.meal, m => ({ ...m, items: m.items.map(i => i.id === swap.item ? { ...i, subs: fn(i) } : i) }));
  const t = planTotals(shown), goal = parseNum(target), diff = goal ? t.kcal - goal : null;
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
      <section className="card menus"><div className="card-head"><h2>{menus.length > 1 ? 'Cardápios da semana' : 'Cardápio de todos os dias'}</h2><button className="btn small ghost" onClick={addMenu}><Plus size={16} />Outro dia</button></div>
        {menus.length > 1 && <><div className="tabs mini-tabs">{menus.map(m => <button key={m.id} aria-current={m.id === cur.id ? 'page' : undefined} onClick={() => { setMenu(m.id); setOpen(new Set()); }}>{daysLabel(m.days)}</button>)}</div>
          <div className="days" role="group" aria-label="Dias deste cardápio">{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} aria-pressed={cur.days.includes(d)} onClick={() => { const n = assignDay(menus, cur.id, d); if (n !== menus) edit({ menus: n }); }}>{DAYS[d]}</button>)}</div>
          {cur.days.length ? <p className="hint">Toque nos dias em que este cardápio vale.</p> : <p className="alert">Escolha os dias deste cardápio, senão ele não vai para o paciente.</p>}{cur.id !== menus[0].id && <button className="btn small ghost" onClick={() => setAsk('menu')}>Excluir este cardápio</button>}</>}</section>
      {shown.map((m, i) => !open.has(m.id) ? <button className="card meal-row" key={m.id} aria-expanded="false" onClick={() => toggle(m.id)}><span className="when"><b>{m.time ? m.time.replace(':', 'h') : ''}</b></span><span className="grow"><b>{m.name}</b><small>{m.items.length ? m.items.map(x => x.name.split(',')[0]).join(', ') : 'Toque para montar'}</small></span><strong>{num(mealTotals(m).kcal, 0)} kcal</strong><ChevronDown size={20} /></button> : <section className="card meal" key={m.id}><header><input type="time" aria-label="Horário" value={m.time} onChange={e => meal(m.id, x => ({ ...x, time: e.target.value }))} /><input className="meal-name" aria-label="Nome da refeição" value={m.name} onChange={e => meal(m.id, x => ({ ...x, name: e.target.value }))} /><b>{num(mealTotals(m).kcal, 0)} kcal</b>
        <span className="acts"><button className="icon-btn" disabled={!i} onClick={() => move(i, -1)} aria-label={`Subir ${m.name}`}><ArrowUp size={18} /></button><button className="icon-btn" disabled={i === shown.length - 1} onClick={() => move(i, 1)} aria-label={`Descer ${m.name}`}><ArrowDown size={18} /></button><button className="icon-btn" onClick={() => m.items.length ? setAsk(m) : edit({ meals: p.meals.filter(x => x.id !== m.id) })} aria-label={`Excluir ${m.name}`}><Trash2 size={18} /></button><button className="icon-btn" aria-expanded="true" onClick={() => toggle(m.id)} aria-label={`Recolher ${m.name}`}><ChevronUp size={20} /></button></span></header>
        <ul className="items">{m.items.map(it => <li key={it.id}><span className="grow"><b>{it.name}</b><small>{num(itemTotals(it).kcal, 0)} kcal</small></span><input className="measure" aria-label={`Medida caseira de ${it.name}`} placeholder="Medida caseira" value={it.measure || ''} onChange={e => meal(m.id, x => ({ ...x, items: x.items.map(y => y.id === it.id ? { ...y, measure: e.target.value } : y) }))} /><GramInput item={it} onChange={g => meal(m.id, x => ({ ...x, items: x.items.map(y => y.id === it.id ? { ...y, grams: g } : y) }))} /><button className="icon-btn" aria-label={`Remover ${it.name}`} onClick={() => meal(m.id, x => ({ ...x, items: x.items.filter(y => y.id !== it.id) }))}><Trash2 size={17} /></button>
          <button className="swapline" onClick={() => setSwap({ meal: m.id, item: it.id })}><Repeat2 size={16} />{it.subs?.length ? <span><b>ou</b> {it.subs.map(s => `${s.name.split(',').slice(0, 2).join(',')} ${num(swapGrams(it, s))} g`).join(' · ')}</span> : <span>Adicionar trocas</span>}</button></li>)}</ul>
        <div className="acts"><button className="btn small ghost" onClick={() => setAdding(m.id)}><Plus size={16} />Alimento</button>{m.items.length > 0 && <button className="btn small ghost" onClick={() => template('meal', m.name, { name: m.name, time: m.time, notes: m.notes, items: m.items })}>Guardar como modelo</button>}</div>
        <textarea rows="1" aria-label={`Observações de ${m.name}`} placeholder="Observações da refeição" value={m.notes || ''} onChange={e => meal(m.id, x => ({ ...x, notes: e.target.value }))} /></section>)}
      <button className="btn ghost wide-btn" onClick={() => { const nid = uid(); edit({ meals: [...p.meals, { id: nid, name: 'Nova refeição', time: '', notes: '', items: [], menu: cur.id }] }); toggle(nid); }}><Plus size={18} />Refeição</button>
      {saved.length > 0 && <button className="btn ghost wide-btn" onClick={() => setReady(true)}>Usar refeição pronta</button>}
      <section className="card"><Field label="Orientações para o paciente" full><textarea rows="4" value={p.guidance || ''} onChange={e => edit({ guidance: e.target.value })} /></Field></section>
    </div>
    <aside className="card result sticky"><Plate totals={t} target={goal} size={190} /><MacroList totals={t} />
      <dl className="kv"><div><dt>Fibras</dt><dd>{num(t.fiber, 0)} g</dd></div>{menus.length > 1 && <div><dt>Cardápio</dt><dd>{daysLabel(cur.days)}</dd></div>}{diff != null && <div><dt>Diferença da meta</dt><dd>{diff > 0 ? '+' : ''}{num(diff, 0)} kcal</dd></div>}{p.macro_targets?.p != null && <div><dt>Meta P / C / G</dt><dd>{num(p.macro_targets.p)} / {num(p.macro_targets.c)} / {num(p.macro_targets.f)}%</dd></div>}</dl>
      <label className="check"><input type="checkbox" checked={nutri} onChange={e => setNutri(e.target.checked)} />Mostrar calorias e macros no PDF</label>
      <button className="btn wide-btn" disabled={making} onClick={() => pdf('mealPlanPdf', { plan: p, patient, showNutrition: nutri }, 'plano-alimentar')}><FileDown size={18} />{making ? 'Gerando…' : 'Plano em PDF'}</button>
      <button className="btn ghost wide-btn" onClick={() => setShop(true)}>Lista de compras</button>
      <button className="btn ghost wide-btn" onClick={() => template('plan', p.title, { meals: p.meals, menus: p.menus, guidance: p.guidance })}>Guardar como modelo</button>
      {id && <button className="btn ghost wide-btn" onClick={() => setAsk('delete')}>Excluir plano</button>}<p className="hint">Composição: {TACO_SOURCE.split('.')[0]}.</p></aside></div>
    <div className="dock"><div className="grow"><p><b>{num(t.kcal, 0)}</b> {goal ? `de ${num(goal, 0)} kcal` : 'kcal'}</p><MacroBar totals={t} /></div><button className="btn" disabled={busy || !dirty} onClick={store}>{busy ? 'Salvando…' : dirty ? 'Salvar plano' : 'Salvo'}</button></div>
    {shop && <ShoppingModal plan={p} patient={patient} onClose={() => setShop(false)} />}
    {ready && <Modal title="Refeições prontas" onClose={() => setReady(false)}><div className="modal-body"><ul className="rows">{saved.map(x => <li key={x.id}><button onClick={() => { const [n] = copyMeals([x.data], cur.id); edit({ meals: [...p.meals, n] }); setOpen(o => new Set(o).add(n.id)); setReady(false); }}><span className="grow"><b>{x.title}</b><small>{x.data.items.map(i => i.name.split(',')[0]).join(', ')}</small></span><strong>{num(mealTotals(x.data).kcal, 0)} kcal</strong></button></li>)}</ul></div></Modal>}
    {ask === 'menu' && <Confirm title="Excluir este cardápio?" text="As refeições dele saem do plano, e os dias voltam para o primeiro cardápio." action="Excluir cardápio" onClose={() => setAsk(null)} onConfirm={async () => dropMenu()} />}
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
