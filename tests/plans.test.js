import { expect, test } from 'vitest';
import { missingText, patientPlans, targetsFrom } from '../src/lib/plans';

const calc = (id, at) => ({ id, patient_id: 'p', created_at: at, inputs: { p: 20, c: 50, f: 30 }, results: { vet: 1600 } });
const meal = (id, status, calc_id, at = '2026-01-01') => ({ id, patient_id: 'p', status, created_at: at, macro_targets: { calc_id } });

test('vínculos do paciente', () => {
  const none = patientPlans({ energy_calculations: [], meal_plans: [] }, 'p');
  expect(missingText(none)).toBe('Falta o plano nutricional e o alimentar');
  const d = { energy_calculations: [calc('c1', '2026-01-01'), calc('c2', '2026-02-01'), { ...calc('x', '2026-03-01'), patient_id: 'outro' }], meal_plans: [meal('m1', 'active', 'c1'), meal('m2', 'draft', 'c2', '2026-02-02'), meal('m3', 'archived', 'c2', '2026-03-02')] };
  const r = patientPlans(d, 'p');
  expect([r.calc.id, r.meal.id, r.outdated, missingText(r)]).toEqual(['c2', 'm1', true, '']);
  expect(targetsFrom(r.calc)).toEqual({ energy_kcal: 1600, macro_targets: { p: 20, c: 50, f: 30, calc_id: 'c2' } });
});
