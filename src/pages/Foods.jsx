import { Food } from '../components/Foods';
import { useDeferredValue, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CATEGORIES, searchFoods, TACO_SOURCE } from '../lib/taco';
import { Empty, Modal, NumInput, Field, Plate, MacroList } from '../components/ui';
import { num, parseNum } from '../lib/format';
import { itemTotals } from '../lib/nutrition';

export const nut = (v, unit = '') => v == null ? 'n/d' : v === -1 ? 'traços' : `${num(v)}${unit}`;
export function FoodSearch({ q, setQ, cat, setCat }) {
  return <div className="toolbar"><label className="search"><Search size={18} /><input type="search" aria-label="Buscar alimento" placeholder="Arroz, banana, frango…" value={q} onChange={e => setQ(e.target.value)} /></label><select aria-label="Grupo" value={cat} onChange={e => setCat(e.target.value)}><option value="">Todos os grupos</option>{CATEGORIES.map((c, i) => <option key={c} value={i}>{c}</option>)}</select></div>;
}
function Detail({ food, onClose }) {
  const [g, setG] = useState('100'), t = itemTotals({ grams: parseNum(g) || 0, per100: food }), k = (parseNum(g) || 0) / 100, s = v => v == null || v === -1 ? v : v * k;
  return <Modal title={food.name} onClose={onClose}><div className="modal-body"><Field label="Quantidade"><NumInput unit="g" value={g} onChange={e => setG(e.target.value)} /></Field>
    {food.hasData ? <div className="food-detail"><Plate totals={t} size={170} /><MacroList totals={t} /></div> : <p className="alert">A TACO não traz a composição deste alimento.</p>}
    <dl className="kv">{[['Fibras', 'fiber', ' g'], ['Sódio', 'sodium', ' mg'], ['Potássio', 'potassium', ' mg'], ['Cálcio', 'calcium', ' mg'], ['Ferro', 'iron', ' mg'], ['Vitamina C', 'vitc', ' mg']].map(([l, key, u]) => <div key={key}><dt>{l}</dt><dd>{nut(s(food[key]), u)}</dd></div>)}</dl></div></Modal>;
}
export default function Foods() {
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [max, setMax] = useState(40), [open, setOpen] = useState(null), dq = useDeferredValue(q);
  const list = useMemo(() => searchFoods(dq, cat), [dq, cat]);
  return <><div className="page-head"><Food name="abacate" size={54} /><h1>Tabela TACO</h1><span className="hint">{list.length} alimentos · valores por 100 g</span></div>
    <FoodSearch q={q} setQ={x => { setQ(x); setMax(40); }} cat={cat} setCat={x => { setCat(x); setMax(40); }} />
    <section className="card flush">{list.length ? <ul className="foods"><li className="foods-head" aria-hidden="true"><span>Alimento</span><span>kcal</span><span>Prot.</span><span>Carb.</span><span>Gord.</span></li>{list.slice(0, max).map(f => <li key={f.id}><button onClick={() => setOpen(f)}><span>{f.name}</span><b data-l="kcal">{f.kcal == null ? 'n/d' : num(f.kcal, 0)}</b>{['p', 'c', 'f'].map(k => <span key={k} data-l={{ p: 'P', c: 'C', f: 'G' }[k]}>{nut(f[k])}</span>)}</button></li>)}</ul> : <Empty title="Nenhum alimento encontrado" text="Tente uma palavra mais curta ou outro grupo." />}
      {list.length > max && <button className="btn ghost wide-btn" onClick={() => setMax(max + 60)}>Mostrar mais</button>}</section>
    <p className="hint">Fonte: {TACO_SOURCE}</p>{open && <Detail food={open} onClose={() => setOpen(null)} />}</>;
}
