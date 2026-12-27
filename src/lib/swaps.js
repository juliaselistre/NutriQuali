// Substituições equivalentes. A quantidade é calculada para igualar a energia ou um macronutriente.
import { FOODS, per100 } from './taco';
import { itemTotals, macroShare } from './nutrition';
import { fold } from './format';

export const BASES = [['kcal', 'Calorias'], ['c', 'Carboidratos'], ['p', 'Proteínas'], ['f', 'Gorduras']];
const round = g => g < 20 ? Math.max(1, Math.round(g)) : Math.round(g / 5) * 5;

const STARCH = /^(batata|mandioca|inhame|cara,|milho|polenta|pamonha|cuscuz|farinha, de mandioca)/;
// Famílias por uso na refeição; a TACO põe batata e mandioca junto das verduras.
export function family(food) {
  if (STARCH.test(food.key)) return 'amido';
  return ['amido', 'vegetal', 'fruta', 'gordura', 'proteina', 'proteina', 'laticinio', 'bebida', 'proteina', 'doce', 'outros', 'industrializado', 'preparacao', 'leguminosa', 'oleaginosa'][food.cat];
}
const FRUITY = /^(macarrao, instantaneo|biscoito|bolo|cereais|creme|curau|mingau|farinha|fermento|salgad|pastel|caldo|toucinho|charque|mortadela|linguica|salame|presunto|apresuntado|hamburguer|empada|coxinha|croquete|caldo)/;

// Do dia a dia: aparecem antes na sugestão. Temperos e itens raros só pela busca.
const COMMON = /^(arroz, (tipo 1|integral), cozido|batata, (inglesa|doce|baroa), cozida|mandioca, cozida|cara, cozido|inhame|milho, verde|cuscuz, de milho, cozido|polenta|lasanha, massa fresca, cozida|macarrao, trigo, cru$|pao, (trigo, (frances|forma)|aveia|milho, forma)|torrada|aveia, flocos|tapioca|frango, (peito, sem pele, (grelhado|cozido)|sobrecoxa, sem pele, assada|coxa, sem pele, cozida)|carne, bovina, (patinho|maminha|coxao mole|coxao duro|file mingnon|lagarto|musculo|acem|contra-file, sem gordura)|porco, lombo|sardinha, assada|merluza, file, assado|pescada, file|salmao|atum|cacao|ovo, de galinha, inteiro, cozido|feijao, (carioca|preto|fradinho|roxo|jalo), cozido|lentilha, cozida|ervilha, enlatada|grao-de-bico|banana, (prata|nanica|maca)|maca,|pera|mamao|manga|laranja, (pera|lima), crua|tangerina|mexerica|melao|melancia|abacaxi, cru|uva|morango|goiaba|kiwi|caqui|ameixa, crua|pessego, aurora|brocolis, cozido|couve-flor, cozida|cenoura, (cozida|crua)|abobrinha|abobora, (cabotian|moranga)|chuchu, cozido|vagem|beterraba, cozida|berinjela, cozida|couve, manteiga, refogada|espinafre|quiabo|repolho|alface|tomate, com semente|pepino|rucula|agriao|acelga|azeite, de oliva|manteiga, sem sal|oleo, de (canola|girassol|soja)|castanha|amendoa|noz|linhaca|iogurte|leite, de vaca|queijo, (minas|ricota|mozarela))/;
const RARE = /^(manjericao|alfavaca|salsa|cebolinha|coentro|alho|cacau|caruru|serralha|taioba|palmito|canjica|farinha|tremoco|guandu|coco|gergelim)/;

// Gramas do substituto que dão o mesmo valor da base escolhida.
export function equivalentGrams(item, per, base = 'kcal') {
  const goal = itemTotals(item)[base], unit = Math.max(0, per?.[base] || 0);
  return goal > 0 && unit > 0 ? round(goal / unit * 100) : null;
}
// A troca guarda a proporção: se a nutricionista muda o alimento principal, a quantidade acompanha.
export const swapGrams = (item, s) => item.grams > 0 ? round(s.ratio * item.grams) : 0;
export const swapTotals = (item, s) => itemTotals({ grams: swapGrams(item, s), per100: s.per100 });

const RULES = [
  [/lactose|leite|laticini/, f => f.cat === 6 || /leite|queijo|requeijao|iogurte|manteiga|creme de leite/.test(f.key)],
  [/gluten|celiac|trigo/, f => /trigo|centeio|cevada|pao,|macarrao|biscoito|bolo|lasanha|pastel|aveia|empada|coxinha|torrada|cerveja/.test(f.key)],
  [/vegetarian|vegan/, f => [4, 5].includes(f.cat) || /carne|frango|peixe|bacon|presunto|linguica|camarao/.test(f.key)],
  [/vegan/, f => [6, 8].includes(f.cat) || /leite|queijo|ovo/.test(f.key)],
  [/\bovos?\b/, f => f.cat === 8 || /\bovo\b|maionese/.test(f.key)],
  [/camarao|frutos do mar|crustace|marisco/, f => /camarao|caranguejo|siri|lagosta|marisco|ostra/.test(f.key)],
  [/peixe|pescado/, f => f.cat === 4],
  [/amendoim/, f => /amendoim|pacoca/.test(f.key)],
  [/castanha|noz|nozes|oleaginos/, f => f.cat === 14 || /castanha|\bnoz/.test(f.key)],
  [/soja/, f => /soja|tofu/.test(f.key)],
];
const SKIP = new Set(['alergia', 'baixa', 'evitar', 'adicionado', 'alimentos', 'comida', 'nenhuma', 'nenhum', 'intolerancia', 'restricao', 'pouco', 'muito', 'dieta', 'cozido', 'cozida', 'integral', 'grelhado', 'sem', 'com']);
// Aviso por nome do alimento. Não substitui a leitura de rótulos nem cobre contaminação.
export function foodAlert(food, patient) {
  const text = fold(`${patient?.allergies || ''} ${patient?.restrictions || ''}`), key = food.key || fold(food.name);
  if (!text.trim()) return false;
  if (RULES.some(([re, hit]) => re.test(text) && hit({ ...food, key }))) return true;
  return text.split(/[^a-z]+/).filter(w => w.length >= 4 && !SKIP.has(w)).some(w => new RegExp(`\\b${w.replace(/s$/, '')}`).test(key));
}

export function suggest(item, { base = 'kcal', patient, limit = 14 } = {}) {
  const src = FOODS.find(f => f.id === item.foodId); if (!src) return [];
  const fam = family(src), a = macroShare(per100Clean(src)), raw = /\bcr[ua]a?\b/;
  return FOODS.filter(f => f.id !== src.id && f.hasData && family(f) === fam && !foodAlert(f, patient)).map(f => {
    const grams = equivalentGrams(item, per100(f), base); if (!grams) return null;
    const ratio = grams / item.grams; if (ratio > 4 || ratio < .2) return null;
    const b = macroShare(per100Clean(f));
    const far = (Math.abs(a.p - b.p) + Math.abs(a.c - b.c) + Math.abs(a.f - b.f)) / 100;
    const cost = far * 2 + Math.abs(Math.log(ratio)) * .5
      + (['amido', 'proteina', 'leguminosa'].includes(fam) && raw.test(f.key) && !raw.test(src.key) ? .9 : 0)
      + (FRUITY.test(f.key) && !FRUITY.test(src.key) ? .8 : 0)
      - (COMMON.test(f.key) ? .8 : 0) + (RARE.test(f.key) ? 1.5 : 0)
      + (/frit[oa]|empanad|com gordura|com pele|saute|em calda|enlatad/.test(f.key) && !/frit[oa]|com gordura|com pele/.test(src.key) ? .5 : 0)
      + (f.key.split(',')[0] === src.key.split(',')[0] ? .25 : 0);
    return cost > 1.4 ? null : { food: f, grams, cost };
  }).filter(Boolean).sort((x, y) => x.cost - y.cost).reduce((out, x) => {
    // no máximo 2 versões do mesmo alimento, para a lista ficar variada
    const n = out.filter(o => o.food.key.split(',')[0] === x.food.key.split(',')[0]).length;
    if (n < 2) out.push(x); return out;
  }, []).slice(0, limit);
}
const per100Clean = f => ({ p: Math.max(0, f.p || 0), c: Math.max(0, f.c || 0), f: Math.max(0, f.f || 0) });
