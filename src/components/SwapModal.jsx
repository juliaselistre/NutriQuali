import { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Empty, Modal } from './ui';
import { FoodSearch } from '../pages/Foods';
import { FOODS, per100, searchFoods } from '../lib/taco';
import { BASES, equivalentGrams, foodAlert, suggest, swapGrams, swapTotals } from '../lib/swaps';
import { itemTotals } from '../lib/nutrition';
import { num, parseNum, toInput } from '../lib/format';

const line = t => `${num(t.kcal, 0)} kcal · P ${num(t.p)} · C ${num(t.c)} · G ${num(t.f)}`;

function Grams({ item, s, onChange }) {
  const [v, setV] = useState(() => toInput(swapGrams(item, s)));
  return <span className="with-unit grams"><input inputMode="decimal" aria-label={`Gramas de ${s.name}`} value={v} onChange={e => { setV(e.target.value); const g = parseNum(e.target.value); if (g > 0) onChange(g / item.grams); }} /><i>g</i></span>;
}

export default function SwapModal({ item, patient, onChange, onManual, onClose }) {
  const swaps = item.subs || [], [base, setBase] = useState('kcal'), [q, setQ] = useState(''), [cat, setCat] = useState('');
  const t = itemTotals(item), searching = q.trim() || cat !== '';
  const auto = useMemo(() => suggest(item, { base, patient }), [item.foodId, item.grams, base, patient]);
  const list = searching ? searchFoods(q, cat).filter(f => f.hasData && f.id !== item.foodId).slice(0, 40).map(food => ({ food, grams: equivalentGrams(item, per100(food), base) })) : auto;
  const set = (id, patch) => onChange(swaps.map(s => s.id === id ? { ...s, ...patch } : s)), drop = id => onChange(swaps.filter(s => s.id !== id));
  function toggle({ food, grams }) {
    const has = swaps.find(s => s.foodId === food.id); if (has) return drop(has.id);
    onChange([...swaps, { id: Math.random().toString(36).slice(2, 10), foodId: food.id, name: food.name, measure: '', ratio: grams / item.grams, per100: per100(food) }]);
  }
  return <Modal title="Trocas" onClose={onClose} wide><div className="modal-body">
    <div className="swap-src"><small>No lugar de</small><b>{item.name}, {num(item.grams)} g</b><small>{line(t)}</small></div>
    {!(item.grams > 0) ? <p className="alert">Informe antes a quantidade em gramas do alimento principal.</p> : <>
      {swaps.length > 0 && <ul className="items swaps">{swaps.map(s => <li key={s.id}><span className="grow"><b>{s.name}</b><small>{line(swapTotals(item, s))}</small>{foodAlert(FOODS.find(f => f.id === s.foodId) || s, patient) && <small className="warn">Confira: pode ir contra a alergia ou restrição</small>}</span><input className="measure" aria-label={`Medida caseira de ${s.name}`} placeholder="Medida caseira" value={s.measure} onChange={e => set(s.id, { measure: e.target.value })} /><Grams item={item} s={s} onChange={ratio => set(s.id, { ratio })} /><button className="icon-btn" aria-label={`Remover troca ${s.name}`} onClick={() => drop(s.id)}><Trash2 size={17} /></button></li>)}</ul>}
      <div className="field"><span className="lbl">Igualar a quantidade por</span><div className="seg" role="group" aria-label="Igualar por">{BASES.filter(([k]) => t[k] > 0).map(([k, l]) => <button key={k} type="button" aria-pressed={base === k} onClick={() => setBase(k)}>{l}</button>)}</div></div>
      <FoodSearch q={q} setQ={setQ} cat={cat} setCat={setCat} />
      <h3>{searching ? 'Resultado da busca' : 'Sugestões'}</h3>
      {list.length ? <ul className="rows pick">{list.map(x => { const on = swaps.some(s => s.foodId === x.food.id), bad = foodAlert(x.food, patient); return <li key={x.food.id}><button aria-pressed={on} disabled={!x.grams && !on} onClick={() => toggle(x)}><span className="grow"><b>{x.food.name}</b><small>{x.grams ? `${num(x.grams)} g · ${line(itemTotals({ grams: x.grams, per100: per100(x.food) }))}` : `Não dá para igualar por ${BASES.find(([k]) => k === base)[1].toLowerCase()}`}</small>{bad && <small className="warn">Confira: pode ir contra a alergia ou restrição</small>}</span>{on ? <Check size={20} className="on" /> : <Plus size={18} />}</button></li>; })}</ul>
        : <Empty title={searching ? 'Não encontrado na TACO' : 'Sem sugestão automática'} text={searching ? 'Você pode cadastrar o alimento à mão.' : 'Busque o alimento acima ou cadastre à mão.'} />}
      <button type="button" className="btn ghost wide-btn" onClick={onManual}>Cadastrar troca fora da TACO</button></>}
  </div><footer><span className="grow" /><button className="btn" onClick={onClose}>Concluir</button></footer></Modal>;
}
