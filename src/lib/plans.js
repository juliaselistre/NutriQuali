import { byDate } from './format';

// Vínculos do paciente: o plano nutricional é o cálculo de metas mais recente;
// o alimentar é o que está em uso ou, na falta dele, o último não arquivado.
export function patientPlans(data, id) {
  const calc = data.energy_calculations.filter(c => c.patient_id === id).sort(byDate('created_at')).at(-1) || null;
  const meals = data.meal_plans.filter(m => m.patient_id === id && m.status !== 'archived').sort(byDate('created_at'));
  const meal = meals.filter(m => m.status === 'active').at(-1) || meals.at(-1) || null;
  return { calc, meal, outdated: Boolean(calc && meal && meal.macro_targets?.calc_id !== calc.id) };
}

export const targetsFrom = calc => calc
  ? { energy_kcal: calc.results.vet, macro_targets: { p: calc.inputs.p, c: calc.inputs.c, f: calc.inputs.f, calc_id: calc.id } }
  : { energy_kcal: null, macro_targets: {} };

export function missingText({ calc, meal }) {
  if (!calc && !meal) return 'Falta o plano nutricional e o alimentar';
  if (!calc) return 'Falta o plano nutricional';
  if (!meal) return 'Falta o plano alimentar';
  return '';
}
