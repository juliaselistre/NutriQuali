import { itemTotals, sumTotals } from './nutrition';

export function recipeInfo({ items = [], servings = 1, yield_g }) {
  const totals = sumTotals(items.map(itemTotals)), weight = yield_g > 0 ? yield_g : items.reduce((t, i) => t + (i.grams || 0), 0), n = Math.max(1, servings || 1);
  const each = f => Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, f(v)]));
  return { weight, portion: weight / n, serving: each(v => v / n), per100: each(v => weight ? v / weight * 100 : 0) };
}
// Receita como alimento do plano: guarda os ingredientes para a lista de compras.
export function recipeFood(r) {
  const i = recipeInfo(r.data);
  return { id: null, name: r.title, hasData: true, ...i.per100, portion: Math.round(i.portion), recipe: { weight: i.weight, items: r.data.items.map(({ foodId, name, grams }) => ({ foodId, name, grams })) } };
}

// Textos iniciais, gerais. A nutricionista revisa e adapta antes de usar.
export const STARTERS = [
  ['Água ao longo do dia', 'Deixe uma garrafa de água sempre à vista, na mesa ou na bolsa.\nBeba aos poucos durante o dia, sem esperar a sede chegar.\nComece o dia com um copo de água.\nSe enjoar do gosto, experimente rodelas de limão, hortelã ou gengibre.\nEm dias quentes ou de exercício, beba mais.\nA cor da urina ajuda a perceber: amarelo-claro costuma indicar boa hidratação.'],
  ['Como ler o rótulo', 'Leia primeiro a lista de ingredientes. Eles aparecem do que tem mais para o que tem menos.\nSe açúcar, gordura ou farinha refinada estão entre os primeiros, o produto é feito principalmente deles.\nO açúcar pode ter outros nomes, como xarope de glicose, maltodextrina e dextrose.\nA lupa na frente da embalagem avisa quando o produto é alto em açúcar adicionado, gordura saturada ou sódio.\nCompare produtos parecidos sempre pela coluna de 100 g ou 100 ml.\nPrefira listas curtas, com ingredientes que você usaria na cozinha.'],
  ['Organizar a semana', 'Escolha um dia para planejar as refeições e fazer a lista de compras.\nCozinhe uma quantidade maior de arroz, feijão e carnes e congele em porções.\nIdentifique cada pote com o nome e a data.\nDeixe verduras lavadas e bem secas, em pote fechado, na geladeira.\nTenha frutas prontas para levar.\nGuarde opções simples para os dias corridos, como ovos e legumes congelados.'],
  ['Comer fora de casa', 'Olhe todo o bufê antes de se servir.\nComece pela salada e pelos legumes, depois escolha a proteína e o acompanhamento.\nPrefira preparações grelhadas, assadas ou cozidas.\nPeça os molhos à parte.\nComa devagar e pare quando se sentir satisfeito.\nUma refeição diferente não estraga a semana. Na próxima, siga normalmente.'],
];
