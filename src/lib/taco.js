import data from '../data/taco.json';
import { fold } from './format';

export const TACO_SOURCE = data.source;
export const CATEGORIES = data.categories;
// No arquivo: null = não analisado; -1 = traços.
export const FOODS = data.foods.map(row => {
  const food = { id: row[0], cat: row[1], name: row[2], key: fold(row[2]) };
  data.columns.forEach((c, i) => { food[c] = row[i + 3]; });
  // A TACO deixa macros de óleos como "não se aplica"; contam como zero nas somas.
  food.hasData = food.kcal != null;
  return food;
});
export const per100 = food => Object.fromEntries(['kcal', 'p', 'c', 'f', 'fiber'].map(k => [k, food[k]]));
export function searchFoods(query, cat = '') {
  const words = fold(query).split(/[\s,]+/).filter(Boolean);
  return FOODS
    .filter(f => (cat === '' || f.cat === Number(cat)) && words.every(w => f.key.includes(w)))
    .sort((a, b) => words.length ? (b.key.startsWith(words[0]) - a.key.startsWith(words[0])) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
}
