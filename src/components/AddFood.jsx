import { useMemo, useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { Empty, Field, FormModal, Modal, NumInput } from './ui';
import { FoodSearch } from '../pages/Foods';
import { useStore } from '../lib/store';
import { foodAlert } from '../lib/swaps';
import { recipeFood } from '../lib/library';
import { per100, searchFoods } from '../lib/taco';
import { itemTotals } from '../lib/nutrition';
import { fold, num, parseNum } from '../lib/format';

const uid = () => Math.random().toString(36).slice(2, 10);

export default function AddFood({ onAdd, onClose, patient, manualOnly, noRecipes }) {
  const { data } = useStore();
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [food, setFood] = useState(null), [manual, setManual] = useState(manualOnly ? { name: '', kcal: '', p: '', c: '', f: '', fiber: '' } : null), [g, setG] = useState('100'), [measure, setMeasure] = useState('');
  const list = useMemo(() => searchFoods(q, cat), [q, cat]), recipes = noRecipes || cat !== '' ? [] : data.library.filter(x => x.kind === 'recipe' && x.data.items.length && fold(x.title).includes(fold(q.trim())));
  const risky = f => f.recipe ? f.recipe.items.some(i => foodAlert(i, patient)) : foodAlert(f, patient);
  if (food || manual) {
    const base = food ? per100(food) : Object.fromEntries(['kcal', 'p', 'c', 'f', 'fiber'].map(k => [k, parseNum(manual[k])]));
    const t = itemTotals({ grams: parseNum(g) || 0, per100: base });
    return <FormModal title={food ? food.name : 'Alimento fora da TACO'} onClose={onClose} submit="Adicionar" extra={<button type="button" className="btn ghost" onClick={() => { if (manualOnly) return onClose(); setFood(null); setManual(null); }}><ArrowLeft size={16} />Voltar</button>} onSubmit={() => {
      const grams = parseNum(g); if (!(grams > 0)) return 'Informe a quantidade em gramas.';
      if (manual && !manual.name.trim()) return 'Informe o nome do alimento.';
      if (manual && !(base.kcal >= 0 && manual.kcal !== '')) return 'Informe as calorias por 100 g.';
      onAdd({ id: uid(), foodId: food?.id ?? null, name: food?.name ?? manual.name.trim(), grams, measure: measure.trim(), per100: base, ...(food?.recipe ? { recipe: food.recipe } : {}) });
    }}><div className="form">
      {manual && <><Field label="Nome" full><input value={manual.name} onChange={e => setManual({ ...manual, name: e.target.value })} /></Field>{[['kcal', 'Energia por 100 g', 'kcal'], ['p', 'Proteínas por 100 g', 'g'], ['c', 'Carboidratos por 100 g', 'g'], ['f', 'Gorduras por 100 g', 'g'], ['fiber', 'Fibras por 100 g', 'g']].map(([k, l, u]) => <Field key={k} label={l}><NumInput unit={u} value={manual[k]} onChange={e => setManual({ ...manual, [k]: e.target.value })} /></Field>)}</>}
      <Field label="Quantidade"><NumInput unit="g" value={g} onChange={e => setG(e.target.value)} /></Field><Field label="Medida caseira" hint="Ex.: 2 colheres de sopa"><input value={measure} onChange={e => setMeasure(e.target.value)} /></Field></div>
      <p className="sumline"><b>{num(t.kcal, 0)} kcal</b> · P {num(t.p)} g · C {num(t.c)} g · G {num(t.f)} g</p></FormModal>;
  }
  return <Modal title="Adicionar alimento" onClose={onClose} wide><div className="modal-body"><FoodSearch q={q} setQ={setQ} cat={cat} setCat={setCat} />
    <ul className="rows pick">{recipes.map(x => { const f = recipeFood(x); return <li key={x.id}><button onClick={() => { setFood(f); setG(String(f.portion)); setMeasure('1 porção'); }}><span className="grow"><b>{x.title}</b><small>Receita · porção de {num(f.portion, 0)} g, {num(f.kcal * f.portion / 100, 0)} kcal</small>{risky(f) && <small className="warn">Confira: um ingrediente pode ir contra a alergia ou restrição</small>}</span><Plus size={18} /></button></li>; })}{list.slice(0, 40).map(f => <li key={f.id}><button disabled={!f.hasData} onClick={() => setFood(f)}><span className="grow"><b>{f.name}</b><small>{f.hasData ? `${num(f.kcal, 0)} kcal por 100 g` : 'Sem composição na TACO'}</small>{foodAlert(f, patient) && <small className="warn">Confira: pode ir contra a alergia ou restrição</small>}</span><Plus size={18} /></button></li>)}</ul>
    {!list.length && !recipes.length && <Empty title="Não encontrado na TACO" />}<button className="btn ghost wide-btn" onClick={() => setManual({ name: q, kcal: '', p: '', c: '', f: '', fiber: '' })}>Cadastrar alimento fora da TACO</button></div></Modal>;
}
