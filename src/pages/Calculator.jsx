import { Food } from '../components/Foods';
import { useState } from 'react';
import { useStore, ofPatient } from '../lib/store';
import { Field, NumInput, Plate, MacroBar, MacroList, Tag } from '../components/ui';
import { ACTIVITY, EQUATIONS, calculateBmi, calculateEnergy, calculateMacros, classifyBmi } from '../lib/nutrition';
import { ageFrom, byDate, isoDate, num, parseNum, toInput } from '../lib/format';

export function prefill(data, id) {
  const p = data.patients.find(x => x.id === id), as = ofPatient(data.body_assessments, id).sort(byDate('measured_at'));
  const last = k => as.filter(a => a[k]).at(-1)?.[k];
  return { sex: ['female', 'male'].includes(p?.sex) ? p.sex : '', age: toInput(ageFrom(p?.birth_date)), weight: toInput(last('weight_kg')), height: toInput(last('height_cm')) };
}

export default function Calculator({ patientId, go, embedded }) {
  const { data, save, say } = useStore(), [pid, setPid] = useState(patientId || ''), [busy, setBusy] = useState(false);
  const [f, setF] = useState(() => ({ sex: '', age: '', weight: '', height: '', eq: 'mifflin', activity: '1,2', injury: '1', adjust: '0', p: '20', c: '50', f: '30', ...(patientId ? prefill(data, patientId) : {}) }));
  const set = k => ({ value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  const v = Object.fromEntries(['age', 'weight', 'height', 'activity', 'injury', 'adjust', 'p', 'c', 'f'].map(k => [k, parseNum(f[k])]));
  const adult = v.age >= 18, okBody = f.sex && v.age <= 120 && v.weight >= 20 && v.weight <= 400 && v.height >= 100 && v.height <= 250;
  const ready = okBody && adult && v.activity > 0 && v.injury > 0 && v.adjust != null;
  const bmi = calculateBmi(v.weight, v.height), cls = classifyBmi(bmi, v.age);
  const geb = ready ? EQUATIONS[f.eq].fn({ sex: f.sex, weightKg: v.weight, heightCm: v.height, age: v.age }) : null;
  const get = ready ? calculateEnergy({ geb, activityFactor: v.activity, injuryFactor: v.injury }) : null, vet = ready ? get + Math.round(v.adjust) : null;
  const sum = (v.p || 0) + (v.c || 0) + (v.f || 0), okPct = Math.abs(sum - 100) < .01 && [v.p, v.c, v.f].every(x => x >= 0);
  const m = ready && okPct && vet > 0 ? calculateMacros({ kcal: vet, proteinPct: v.p, carbsPct: v.c, fatPct: v.f }) : null;
  const totals = m ? { kcal: vet, p: m.proteinG, c: m.carbsG, f: m.fatG } : { kcal: vet || 0, p: 0, c: 0, f: 0 };
  async function store() {
    setBusy(true);
    try {
      await save('energy_calculations', { patient_id: pid, calculated_at: isoDate(), inputs: { ...v, sex: f.sex, equation: f.eq }, results: { geb, get, vet, bmi, macros: { p: m.proteinG, c: m.carbsG, f: m.fatG } } });
      say('Cálculo salvo no prontuário'); if (!embedded) go('pacientes', pid, 'calculos');
    } catch (e) { console.error(e); say('Não foi possível salvar. Tente de novo.'); }
    setBusy(false);
  }
  return <>
    {!embedded && <div className="page-head"><Food name="maca" size={54} /><h1>Calculadora nutricional</h1></div>}
    <div className="calc"><div className="calc-form"><section className="card"><div className="form">
      {!embedded && <Field label="Paciente" full hint="Opcional. Preenche os dados e permite salvar no prontuário."><select value={pid} onChange={e => { setPid(e.target.value); if (e.target.value) setF({ ...f, ...prefill(data, e.target.value) }); }}><option value="">Cálculo avulso</option>{[...data.patients].sort((a, b) => a.full_name.localeCompare(b.full_name)).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>}
      <Field label="Sexo na equação"><select {...set('sex')}><option value="">Escolha</option><option value="female">Feminino</option><option value="male">Masculino</option></select></Field>
      <Field label="Idade"><NumInput unit="anos" {...set('age')} /></Field><Field label="Peso"><NumInput unit="kg" {...set('weight')} /></Field><Field label="Altura"><NumInput unit="cm" {...set('height')} /></Field>
      <Field label="Equação" full><select {...set('eq')}>{Object.entries(EQUATIONS).map(([k, e]) => <option key={k} value={k}>{e.label}</option>)}</select></Field>
      <Field label="Nível de atividade"><select value={ACTIVITY.find(a => a.value === v.activity)?.value ?? ''} onChange={e => e.target.value && setF({ ...f, activity: toInput(e.target.value) })}><option value="">Personalizado</option>{ACTIVITY.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}</select></Field>
      <Field label="Fator de atividade"><NumInput {...set('activity')} /></Field>
      <Field label="Fator de injúria" hint="Use 1 quando não se aplica"><NumInput {...set('injury')} /></Field>
      <Field label="Ajuste pelo objetivo" hint="Negativo para déficit"><span className="with-unit"><input inputMode="text" autoComplete="off" aria-label="Ajuste pelo objetivo em kcal" {...set('adjust')} /><i>kcal</i></span></Field>
      <fieldset className="full pcts"><legend>Distribuição de macronutrientes</legend><Field label="Proteínas"><NumInput unit="%" {...set('p')} /></Field><Field label="Carboidratos"><NumInput unit="%" {...set('c')} /></Field><Field label="Gorduras"><NumInput unit="%" {...set('f')} /></Field>{!okPct && <p className="alert">A soma está em {num(sum)}%. Precisa fechar em 100%.</p>}</fieldset>
    </div></section>{ready && <div className="dock"><div className="grow"><p><b>{num(vet, 0)}</b> kcal de VET</p><MacroBar totals={totals} /></div><p>GEB {num(geb, 0)}<br />GET {num(get, 0)}</p></div>}</div>
    <section className="card result" aria-live="polite">
      {v.age != null && !adult ? <p className="alert">Estas equações valem para adultos a partir de 18 anos.</p> : !ready && <p className="hint">Preencha sexo, idade, peso (20 a 400 kg) e altura (100 a 250 cm) para ver o resultado.</p>}
      <Plate totals={totals} size={210} />{m && <MacroList totals={totals} weight={v.weight} />}
      <dl className="kv"><div><dt>TMB / GEB</dt><dd>{num(geb, 0)} kcal</dd></div><div><dt>GET</dt><dd>{num(get, 0)} kcal</dd></div><div><dt>VET</dt><dd>{num(vet, 0)} kcal</dd></div><div><dt>IMC</dt><dd>{num(bmi)} {bmi && v.age != null && <Tag tone={cls.tone}>{cls.label}</Tag>}</dd></div></dl>
      {ready && vet < geb && <p className="alert">O VET ficou abaixo do gasto basal estimado.</p>}
      {pid && <button className="btn wide-btn" disabled={!m || busy} onClick={store}>Salvar no prontuário</button>}
      <p className="hint">TMB e GEB usam a mesma estimativa. GET = GEB × atividade × injúria. VET = GET + ajuste. A conduta é da nutricionista.</p>
    </section></div>
  </>;
}
