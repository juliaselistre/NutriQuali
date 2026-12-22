import { expect, test } from 'vitest';
import * as n from '../src/lib/nutrition';
import { ageFrom, parseNum } from '../src/lib/format';
import { FOODS, searchFoods, per100 } from '../src/lib/taco';

test('equações de energia', () => {
  const w = { sex: 'female', weightKg: 70, heightCm: 165, age: 30 };
  expect(n.mifflinStJeor(w)).toBe(1420);
  expect(n.mifflinStJeor({ ...w, sex: 'male' })).toBe(1586);
  expect(n.harrisBenedictRevised(w)).toBe(1476);
  expect(n.calculateEnergy({ geb: 1420, activityFactor: 1.55, injuryFactor: 1.1 })).toBe(2421);
});
test('macros fecham com a energia', () => {
  expect(n.calculateMacros({ kcal: 2000 })).toEqual({ proteinG: 100, carbsG: 250, fatG: 67 });
  expect(() => n.calculateMacros({ kcal: 2000, proteinPct: 30 })).toThrow();
});
test('IMC e classificação por idade', () => {
  expect(n.calculateBmi(70, 165)).toBe(25.7);
  expect(n.calculateBmi(70, 0)).toBeNull();
  expect(n.classifyBmi(25.7, 40).label).toBe('Sobrepeso');
  expect(n.classifyBmi(25.7, 65).label).toBe('Eutrofia (idoso)');
  expect(n.classifyBmi(25.7, 12).label).toMatch('curvas');
});
test('gordura por dobras', () => {
  expect(n.bodyFatFromSkinfolds({ sex: 'female', age: 37, folds: { triceps: 24, suprailiac: 24, thigh: 32 } }).pct).toBe(30.8);
  expect(n.bodyFatFromSkinfolds({ sex: 'male', age: 30, folds: { chest: 18, abdominal: 22, thigh: 20 } }).pct).toBe(17.9);
  expect(n.bodyFatFromSkinfolds({ sex: 'male', age: 30, folds: { triceps: 18 } })).toBeNull();
});
test('números no formato brasileiro', () => {
  expect(parseNum('72,5')).toBe(72.5); expect(parseNum('1.650,5')).toBe(1650.5); expect(parseNum('72.5')).toBe(72.5);
  expect(parseNum('')).toBeNull(); expect(parseNum('abc')).toBeNull(); expect(parseNum('-300')).toBe(-300);
});
test('idade não vira antes do aniversário', () => {
  expect(ageFrom('1990-12-23', new Date(2026, 11, 22))).toBe(35); expect(ageFrom('1990-12-22', new Date(2026, 11, 22))).toBe(36);
});
test('TACO: total, busca sem acento e soma', () => {
  expect(FOODS).toHaveLength(597);
  expect(searchFoods('feijao carioca cozido')[0].name).toBe('Feijão, carioca, cozido');
  const oil = FOODS.find(f => f.name === 'Azeite, de oliva, extra virgem');
  expect(n.itemTotals({ grams: 10, per100: per100(oil) })).toEqual({ kcal: 88.4, p: 0, c: 0, f: 10, fiber: 0 });
});
