// Cardápios por dia da semana e lista de compras.
import { FOODS } from './taco';
import { mealTotals, sumTotals } from './nutrition';
import { fold, num } from './format';

export const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const ALL = [0, 1, 2, 3, 4, 5, 6], same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
export function daysLabel(days) {
  if (!days?.length) return 'Sem dia definido';
  if (same(days, ALL)) return 'Todos os dias'; if (same(days, [1, 2, 3, 4, 5])) return 'Segunda a sexta'; if (same(days, [0, 6])) return 'Fim de semana'; if (same(days, [1, 2, 3, 4, 5, 6])) return 'Segunda a sábado';
  return [1, 2, 3, 4, 5, 6, 0].filter(d => days.includes(d)).map(d => DAYS[d]).join(', ');
}
export const menusOf = plan => plan.menus?.length ? plan.menus : [{ id: 'base', days: ALL }];
export function mealsOf(plan, id) { const first = menusOf(plan)[0].id; return (plan.meals || []).filter(m => (m.menu || first) === id); }
// Cada dia pertence a um só cardápio. Tirar um dia do cardápio atual devolve ao primeiro.
export function assignDay(menus, id, day) {
  const cur = menus.find(m => m.id === id), owned = cur.days.includes(day), to = owned ? menus[0].id : id;
  return owned && id === to ? menus : menus.map(m => ({ ...m, days: m.id === to ? [...new Set([...m.days, day])].sort() : m.days.filter(d => d !== day) }));
}
// Média diária, ponderada pelos dias de cada cardápio.
export function planDay(plan) {
  const used = menusOf(plan).filter(m => m.days.length), n = used.reduce((t, m) => t + m.days.length, 0) || 1;
  return sumTotals(used.map(m => { const t = sumTotals(mealsOf(plan, m.id).map(mealTotals)); return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v * m.days.length / n])); }));
}

const SECTION = ['Grãos, pães e massas', 'Verduras e legumes', 'Frutas', 'Óleos e gorduras', 'Peixes', 'Carnes', 'Leite e derivados', 'Bebidas', 'Ovos', 'Doces', 'Diversos', 'Industrializados', 'Preparações', 'Feijões e outras leguminosas', 'Castanhas e sementes'];
const STARCH = /^(batata|mandioca|inhame|cara,)/, READY = /cozid|grelhad|assad|refogad|frit[oa]|saute/;
export function shoppingList(plan, weeks = 1) {
  const sum = new Map();
  const add = (i, grams) => {
    if (!(grams > 0)) return;
    const food = FOODS.find(f => f.id === i.foodId), key = i.foodId ? `t${i.foodId}` : `n${fold(i.name)}`;
    const old = sum.get(key) || { name: i.name, grams: 0, ready: READY.test(fold(i.name)), section: food ? (STARCH.test(food.key) ? SECTION[1] : SECTION[food.cat]) : 'Outros' };
    old.grams += grams; sum.set(key, old);
  };
  menusOf(plan).forEach(m => mealsOf(plan, m.id).forEach(meal => meal.items.forEach(i => {
    const total = (i.grams || 0) * m.days.length * weeks;
    if (i.recipe?.items?.length && i.recipe.weight > 0) i.recipe.items.forEach(x => add(x, x.grams / i.recipe.weight * total)); else add(i, total);
  })));
  return [...SECTION, 'Outros'].map(section => ({ section, items: [...sum.values()].filter(x => x.section === section).sort((a, b) => a.name.localeCompare(b.name)) })).filter(s => s.items.length);
}
export const weight = g => g >= 1000 ? `${num(g / 1000, 2)} kg` : `${num(g < 20 ? Math.ceil(g) : Math.ceil(g / 5) * 5, 0)} g`;
export const shoppingText = (list, first) => `Olá${first ? `, ${first}` : ''}! Sua lista de compras:\n\n${list.map(s => `*${s.section}*\n${s.items.map(i => `• ${i.name}: ${weight(i.grams)}`).join('\n')}`).join('\n\n')}`;
