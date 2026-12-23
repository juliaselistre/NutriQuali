import { useState } from 'react';
import { FileDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { Confirm, Empty, Field, FormModal, MacroList, Modal, NumInput, Plate } from '../components/ui';
import AddFood from '../components/AddFood';
import { recipeInfo, STARTERS } from '../lib/library';
import { planDay } from '../lib/menus';
import { num, parseNum, toInput } from '../lib/format';
import { mealTotals } from '../lib/nutrition';
import { usePdf } from '../lib/usePdf';

function GuidanceForm({ item, onClose }) {
  const { save, say } = useStore(), [f, setF] = useState({ title: item?.title || '', text: item?.data?.text || '' });
  return <FormModal title={item?.id ? 'Editar orientação' : 'Nova orientação'} onClose={onClose} wide onSubmit={async () => { if (!f.title.trim() || !f.text.trim()) return 'Preencha o título e o texto.'; await save('library', { kind: 'guidance', title: f.title.trim(), data: { text: f.text.trim() } }, item?.id); say('Orientação guardada'); }}><div className="form"><Field label="Título" full><input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field><Field label="Texto" full><textarea rows="9" value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></Field></div></FormModal>;
}

function RecipeForm({ item, onClose }) {
  const { save, say } = useStore(), d = item?.data, [f, setF] = useState({ title: item?.title || '', servings: String(d?.servings || 1), yield_g: toInput(d?.yield_g), steps: d?.steps || '', items: (d?.items || []).map(i => ({ ...i, g: toInput(i.grams) })) }), [adding, setAdding] = useState(false);
  const items = f.items.map(({ g, ...i }) => ({ ...i, grams: parseNum(g) || 0 })), servings = parseNum(f.servings), info = recipeInfo({ items, servings, yield_g: parseNum(f.yield_g) });
  if (adding) return <AddFood noRecipes onClose={() => setAdding(false)} onAdd={i => setF(o => ({ ...o, items: [...o.items, { ...i, g: toInput(i.grams) }] }))} />;
  return <FormModal title={item ? 'Editar receita' : 'Nova receita'} onClose={onClose} wide submit="Salvar receita" onSubmit={async () => {
    if (!f.title.trim()) return 'Dê um nome à receita.'; if (!items.length || items.some(i => !(i.grams > 0))) return 'Coloque os ingredientes com a quantidade em gramas.'; if (!(Number.isInteger(servings) && servings > 0)) return 'Informe quantas porções a receita rende.';
    await save('library', { kind: 'recipe', title: f.title.trim(), data: { servings, yield_g: parseNum(f.yield_g), steps: f.steps.trim(), items } }, item?.id); say('Receita salva');
  }}><div className="form"><Field label="Nome da receita" full><input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field><Field label="Rende"><NumInput unit="porções" value={f.servings} onChange={e => setF({ ...f, servings: e.target.value })} /></Field><Field label="Peso final pronto" hint="Opcional. Deixa a porção mais exata."><NumInput unit="g" value={f.yield_g} onChange={e => setF({ ...f, yield_g: e.target.value })} /></Field></div>
    <h3>Ingredientes</h3><ul className="items">{f.items.map(i => <li key={i.id}><span className="grow"><b>{i.name}</b></span><input className="measure" aria-label={`Medida caseira de ${i.name}`} placeholder="Medida caseira" value={i.measure || ''} onChange={e => setF({ ...f, items: f.items.map(x => x.id === i.id ? { ...x, measure: e.target.value } : x) })} /><span className="with-unit grams"><input inputMode="decimal" aria-label={`Gramas de ${i.name}`} value={i.g} onChange={e => setF({ ...f, items: f.items.map(x => x.id === i.id ? { ...x, g: e.target.value } : x) })} /><i>g</i></span><button type="button" className="icon-btn" aria-label={`Remover ${i.name}`} onClick={() => setF({ ...f, items: f.items.filter(x => x.id !== i.id) })}><Trash2 size={17} /></button></li>)}</ul>
    <button type="button" className="btn small ghost" onClick={() => setAdding(true)}><Plus size={16} />Ingrediente</button>
    {items.length > 0 && <p className="sumline">Porção de {num(info.portion, 0)} g: <b>{num(info.serving.kcal, 0)} kcal</b> · P {num(info.serving.p)} g · C {num(info.serving.c)} g · G {num(info.serving.f)} g</p>}
    <Field label="Modo de preparo" full><textarea rows="5" value={f.steps} onChange={e => setF({ ...f, steps: e.target.value })} /></Field></FormModal>;
}

function RecipeView({ item, onClose, onEdit }) {
  const [pdf, busy] = usePdf(), i = recipeInfo(item.data);
  return <Modal title={item.title} onClose={onClose}><div className="modal-body"><div className="food-detail"><Plate totals={i.serving} size={160} /><p className="hint">Por porção de {num(i.portion, 0)} g. Rende {item.data.servings}.</p><MacroList totals={i.serving} /></div><h3>Ingredientes</h3><ul className="dots">{item.data.items.map(x => <li key={x.id}>{x.name}: {x.measure ? `${x.measure} (${num(x.grams)} g)` : `${num(x.grams)} g`}</li>)}</ul>{item.data.steps && <><h3>Modo de preparo</h3><p className="pre">{item.data.steps}</p></>}</div><footer><button className="btn ghost" onClick={onEdit}><Pencil size={17} />Editar</button><span className="grow" /><button className="btn" disabled={busy} onClick={() => pdf('recipePdf', { recipe: item }, 'receita')}><FileDown size={18} />PDF</button></footer></Modal>;
}

const TABS = [['recipe', 'Receitas'], ['guidance', 'Orientações'], ['meal', 'Refeições'], ['plan', 'Planos']];
export default function Library() {
  const { data, remove, say } = useStore(), [tab, setTab] = useState('recipe'), [form, setForm] = useState(null), [view, setView] = useState(null), [del, setDel] = useState(null);
  const list = data.library.filter(x => x.kind === tab).sort((a, b) => a.title.localeCompare(b.title)), can = tab === 'recipe' || tab === 'guidance';
  const sub = x => x.kind === 'recipe' ? `${num(recipeInfo(x.data).serving.kcal, 0)} kcal por porção · rende ${x.data.servings}` : x.kind === 'guidance' ? x.data.text.split('\n')[0] : x.kind === 'meal' ? `${num(mealTotals(x.data).kcal, 0)} kcal · ${x.data.items.map(i => i.name.split(',')[0]).join(', ')}` : `${num(planDay(x.data).kcal, 0)} kcal por dia`;
  const starters = STARTERS.filter(([t]) => !data.library.some(x => x.kind === 'guidance' && x.title === t));
  return <><div className="page-head"><h1>Modelos e receitas</h1>{can && <button className="btn" onClick={() => setForm({})}><Plus size={18} />{tab === 'recipe' ? 'Receita' : 'Orientação'}</button>}</div>
    <div className="toolbar"><div className="seg" role="group" aria-label="Tipo">{TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div></div>
    <section className="card flush">{list.length ? <ul className="rows with-act">{list.map(x => <li key={x.id}><button disabled={!can} onClick={() => x.kind === 'recipe' ? setView(x) : setForm(x)}><span className="grow"><b>{x.title}</b><small className="clip">{sub(x)}</small></span></button><button className="icon-btn" aria-label={`Excluir ${x.title}`} onClick={() => setDel(x)}><Trash2 size={17} /></button></li>)}</ul> : <Empty title={{ recipe: 'Nenhuma receita ainda', guidance: 'Nenhuma orientação guardada', meal: 'Nenhuma refeição guardada', plan: 'Nenhum plano guardado' }[tab]} text={{ recipe: 'O sistema calcula os nutrientes por porção, e a receita pode entrar no plano alimentar.', guidance: 'Escreva uma vez e use com todos os pacientes, em Documentos.', meal: 'Abra um plano alimentar e toque em Guardar como modelo na refeição.', plan: 'Abra um plano alimentar pronto e toque em Guardar como modelo.' }[tab]} />}</section>
    {tab === 'guidance' && starters.length > 0 && <section className="card flush"><h2 className="pad">Textos para começar</h2><ul className="rows">{starters.map(([t, text]) => <li key={t}><button onClick={() => setForm({ title: t, data: { text } })}><span className="grow"><b>{t}</b><small className="clip">{text.split('\n')[0]}</small></span><Plus size={18} /></button></li>)}</ul></section>}
    {form && tab === 'recipe' && <RecipeForm item={form.id ? form : null} onClose={() => setForm(null)} />}{form && tab === 'guidance' && <GuidanceForm item={form} onClose={() => setForm(null)} />}
    {view && <RecipeView item={view} onClose={() => setView(null)} onEdit={() => { setForm(view); setView(null); }} />}
    {del && <Confirm title={`Excluir ${del.title}?`} text="Os planos que já usam este modelo não mudam." action="Excluir modelo" onClose={() => setDel(null)} onConfirm={async () => { await remove('library', del.id); say('Modelo excluído'); }} />}</>;
}
