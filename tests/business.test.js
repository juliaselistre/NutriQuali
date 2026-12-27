import { expect, test } from 'vitest';
import { addMonths, monthSummary, packageUse, split, statusOf } from '../src/lib/money';
import { assignDay, daysLabel, mealsOf, menusOf, planDay, shoppingList, weight } from '../src/lib/menus';
import { recipeFood, recipeInfo } from '../src/lib/library';
import { FOODS, per100 } from '../src/lib/taco';

const it = (id, grams) => { const f = FOODS.find(x => x.id === id); return { id: `${id}`, foodId: id, name: f.name, grams, per100: per100(f) }; };

test('parcelas somam o total e respeitam o fim do mês', () => {
  expect(split(100, 3)).toEqual([33.34, 33.33, 33.33]); expect(split(250.5, 4).reduce((a, b) => a + b * 100, 0) / 100).toBeCloseTo(250.5, 5);
  expect([0, 1, 2].map(n => addMonths('2026-12-31', n))).toEqual(['2026-12-31', '2027-01-31', '2027-02-28']);
});
test('resumo do mês e situação', () => {
  const P = (amount, due_date, paid_at = null) => ({ amount, due_date, paid_at }), l = [P(100, '2026-12-10', '2026-12-10'), P(50, '2026-12-28'), P(70, '2026-11-20'), P(30, '2026-11-05', '2026-12-01'), P(90, '2027-01-05')];
  expect(monthSummary(l, '2026-12', '2026-12-22')).toEqual({ received: 130, open: 50, late: 70 });
  expect(statusOf(P(1, '2026-12-22'), '2026-12-22')).toBe('open');
});
test('uso do pacote', () => {
  const c = d => ({ status: 'done', occurred_at: new Date(`${d}T15:00:00`).toISOString() });
  expect(packageUse([{ sessions: 4, issued_at: '2026-10-01' }, { sessions: null, issued_at: '2026-10-01' }], [c('2026-09-20'), c('2026-10-01'), c('2026-11-01'), { ...c('2026-12-30'), status: 'scheduled' }])).toEqual({ bought: 4, used: 2, left: 2 });
  expect(packageUse([], [])).toBeNull();
});
test('cardápios: dias nunca ficam repetidos nem perdidos', () => {
  let m = [{ id: 'a', days: [1, 2, 3, 4, 5] }, { id: 'b', days: [0, 6] }];
  m = assignDay(m, 'b', 5); expect(m.map(x => x.days)).toEqual([[1, 2, 3, 4], [0, 5, 6]]); m = assignDay(m, 'b', 0); expect(m.map(x => x.days)).toEqual([[0, 1, 2, 3, 4], [5, 6]]); expect(assignDay(m, 'a', 1)).toBe(m);
  expect(daysLabel([0, 6])).toBe('Fim de semana'); expect(daysLabel([1, 3])).toBe('Seg, Qua');
});
test('média da semana e plano antigo sem cardápios', () => {
  const day = k => ({ items: [{ grams: 100, per100: { kcal: k, p: 0, c: 0, f: 0, fiber: 0 } }] });
  expect(planDay({ meals: [day(1400)] }).kcal).toBe(1400); expect(menusOf({ meals: [] })[0].days).toHaveLength(7);
  const p = { menus: [{ id: 'a', days: [1, 2, 3, 4, 5] }, { id: 'b', days: [0, 6] }], meals: [day(1400), { ...day(2100), menu: 'b' }] };
  expect(mealsOf(p, 'a')).toHaveLength(1); expect(planDay(p).kcal).toBeCloseTo(1600, 5);
});
test('lista de compras soma dias, cardápios e receitas', () => {
  const rec = recipeFood({ title: 'Bolo', data: { servings: 4, items: [it(7, 200), it(1, 200)] } });
  const p = { menus: [{ id: 'a', days: [1, 2, 3, 4, 5] }, { id: 'b', days: [0, 6] }], meals: [{ items: [it(1, 100), { foodId: null, name: 'Bolo', grams: 100, per100: {}, recipe: rec.recipe }] }, { menu: 'b', items: [it(1, 50)] }] };
  const all = shoppingList(p).flatMap(s => s.items); expect(all.find(i => i.name === 'Arroz, integral, cozido').grams).toBe(850); expect(all.find(i => i.name === 'Aveia, flocos, crua').grams).toBe(250);
  expect(weight(850)).toBe('850 g'); expect(weight(1250)).toBe('1,25 kg'); expect(weight(12.2)).toBe('13 g');
});
test('receita: porção e rendimento', () => {
  const items = [{ grams: 200, per100: { kcal: 300, p: 10, c: 50, f: 5, fiber: 2 } }, { grams: 100, per100: { kcal: 100, p: 0, c: 0, f: 0, fiber: 0 } }];
  const r = recipeInfo({ items, servings: 2, yield_g: 250 }); expect(r.serving.kcal).toBe(350); expect(r.portion).toBe(125); expect(r.per100.kcal).toBe(280); expect(recipeInfo({ items, servings: 3 }).portion).toBe(100);
});
