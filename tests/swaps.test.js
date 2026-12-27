import { expect, test } from 'vitest';
import { equivalentGrams, foodAlert, suggest, swapGrams, swapTotals } from '../src/lib/swaps';
import { FOODS, per100 } from '../src/lib/taco';
const food = n => FOODS.find(f => f.name === n), item = (n, grams) => ({ foodId: food(n).id, name: n, grams, per100: per100(food(n)) });

test('quantidade equivalente por energia e por carboidrato', () => {
  const rice = item('Arroz, tipo 1, cozido', 100); // 128 kcal, 28,1 g de carboidrato
  expect(equivalentGrams(rice, per100(food('Mandioca, cozida')))).toBe(Math.round(128 / food('Mandioca, cozida').kcal * 100 / 5) * 5);
  expect(equivalentGrams(rice, { kcal: 100, c: 0 }, 'c')).toBeNull();
});
test('a troca acompanha a mudança do alimento principal sem perder precisão', () => {
  const it = item('Arroz, tipo 1, cozido', 100), s = { ratio: 1.5, per100: { kcal: 80, p: 1, c: 19, f: 0 } };
  expect(swapGrams(it, s)).toBe(150); expect(swapGrams({ ...it, grams: 1 }, s)).toBe(2); expect(swapGrams({ ...it, grams: 200 }, s)).toBe(300);
  expect(swapTotals(it, s).kcal).toBe(120);
});
test('sugestões ficam perto da mesma energia', () => {
  for (const n of ['Arroz, integral, cozido', 'Frango, peito, sem pele, grelhado', 'Banana, prata, crua', 'Feijão, carioca, cozido']) {
    const it = item(n, 120), goal = it.per100.kcal * 1.2, l = suggest(it); expect(l.length).toBeGreaterThan(4);
    l.forEach(x => expect(Math.abs(x.food.kcal * x.grams / 100 - goal) / goal).toBeLessThan(.06));
  }
});
test('alergias e restrições', () => {
  const a = (n, allergies, restrictions = '') => foodAlert(food(n), { allergies, restrictions });
  expect(a('Camarão, Rio Grande, grande, cozido', 'Camarão')).toBe(true); expect(a('Queijo, minas, frescal', '', 'Baixa lactose')).toBe(true); expect(a('Pão, trigo, francês', 'Glúten')).toBe(true);
  expect(a('Frango, peito, sem pele, grelhado', '', 'Vegetariana')).toBe(true); expect(a('Arroz, integral, cozido', 'Camarão', 'Baixa lactose, vegetariana')).toBe(false); expect(a('Arroz, integral, cozido', '')).toBe(false);
  expect(suggest(item('Frango, peito, sem pele, grelhado', 120), { patient: { allergies: 'Peixe' } }).some(x => x.food.cat === 4)).toBe(false);
});
