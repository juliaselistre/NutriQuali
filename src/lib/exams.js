// Leitura de resultados e pontos de atenção. Compara com a referência impressa pelo
// laboratório; só na falta dela usa uma referência geral para adultos, com a fonte citada.
// Não é diagnóstico: apenas indica o que está fora da faixa.
import { ageFrom, fold, num, parseNum, toDate } from './format';

const SBD = 'Sociedade Brasileira de Diabetes', SBC = 'Diretriz Brasileira de Dislipidemias 2025', CPL = 'Consenso Brasileiro do Perfil Lipídico', OMS = 'OMS 2024', SBEM = 'SBEM e SBPC/ML';
// [nome, unidade, apelidos em texto sem acento, referência geral, aceita 3 casas decimais]
export const MARKERS = [
  { name: 'Hemoglobina glicada', unit: '%', re: /hemoglobina glicada|hb ?a1c|a1c/, ref: { lt: 5.7, src: SBD } },
  { name: 'Glicemia de jejum', unit: 'mg/dL', re: /glic(?:ose|emia)(?! (?:media|pos|estimada|casual|ao acaso|apos))/, ref: { lt: 100, src: SBD } },
  { name: 'Insulina', unit: 'µUI/mL', re: /insulina(?! resist)/ },
  { name: 'Colesterol não-HDL', unit: 'mg/dL', re: /(?:colesterol )?nao[- ]?hdl/ },
  { name: 'VLDL', unit: 'mg/dL', re: /(?:colesterol )?vldl/ },
  { name: 'HDL', unit: 'mg/dL', re: /(?:colesterol )?\bhdl/, ref: { gt: 40, src: CPL } },
  { name: 'LDL', unit: 'mg/dL', re: /(?:colesterol )?\bldl/, ref: { lt: 115, src: `${SBC}, meta para baixo risco` } },
  { name: 'Colesterol total', unit: 'mg/dL', re: /colesterol total|^colesterol(?=\W*(?:$|resultado|\d))/, ref: { lt: 190, src: CPL } },
  { name: 'Triglicerídeos', unit: 'mg/dL', re: /triglicer[ií]de[a-z]*|triglicer[a-z]+/, ref: { lt: 150, src: `${CPL}, em jejum` } },
  { name: 'Hemoglobina', unit: 'g/dL', re: /\bhemoglobina(?! (?:glicada|corpuscular))/, ref: { byAge: 65, female: { gte: 12 }, male: { gte: 13 }, src: `${OMS}, fora da gestação` } },
  { name: 'Hematócrito', unit: '%', re: /hematocrito/ },
  { name: 'Ferritina', unit: 'ng/mL', re: /ferritina/ },
  { name: 'Ferro sérico', unit: 'µg/dL', re: /ferro(?: serico)?\b/ },
  { name: 'Vitamina D', unit: 'ng/mL', re: /vitamina d\b|25[- ]?(?:\(oh\)|hidroxi|oh)[a-z -]*d?/, ref: { gte: 20, src: SBEM } },
  { name: 'Vitamina B12', unit: 'pg/mL', re: /vitamina b ?12|cobalamina/ },
  { name: 'Ácido fólico', unit: 'ng/mL', re: /acido folico|folato/ },
  { name: 'TSH', unit: 'µUI/mL', re: /\btsh\b|hormonio tireoestimulante/, dec: true },
  { name: 'T4 livre', unit: 'ng/dL', re: /t4 livre|tiroxina livre/, dec: true },
  { name: 'Creatinina', unit: 'mg/dL', re: /creatinina(?! (?:urin|na urina))/, dec: true },
  { name: 'Ureia', unit: 'mg/dL', re: /\bureia/ },
  { name: 'Ácido úrico', unit: 'mg/dL', re: /acido urico/ },
  { name: 'TGO', unit: 'U/L', re: /\btgo\b|\bast\b|aspartato|oxal(?:o)?acetica/ },
  { name: 'TGP', unit: 'U/L', re: /\btgp\b|\balt\b|alanina|piruvica/ },
  { name: 'Gama GT', unit: 'U/L', re: /gama[- ]?gt|\bggt\b|gama[- ]?glutamil/ },
  { name: 'PCR', unit: 'mg/L', re: /proteina c[- ]?reativa|\bpcr\b/ },
];

const plain = s => fold(s).replace(/[μµ]/g, 'u');
const unitKey = u => plain(u).replace(/\s/g, '').replace('mcg', 'ug').replace(/^ui\/l$|^iu\/l$/, 'u/l').replace(/^u?(?:ui|iu)\/ml$|^mui\/l$|^miu\/l$|^mu\/l$/, 'uui/ml');
const UNITS = String.raw`%|(?:mg|g|ng|pg|ug|mcg)\s?\/\s?(?:dl|ml|l)|[um]?(?:ui|iu)\s?\/\s?(?:ml|l)|u\s?\/\s?l|mu\s?\/\s?l`;
const N = String.raw`(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)`;
const toNumber = (s, dec) => !dec && /^\d{1,3}(?:\.\d{3})+$/.test(s) ? Number(s.replace(/\./g, '')) : parseNum(s);

// "70 a 99", "< 150", "até 5,6", "superior a 40", "13,0 - 17,0 g/dL"
export function parseRef(text, dec) {
  const t = plain(text || ''), n = s => toNumber(s, dec);
  let m = t.match(new RegExp(`${N}\\s*(?:${UNITS})?\\s*(?:a|ate|-|–|e)\\s*${N}`));
  if (m && n(m[1]) < n(m[2])) return { gte: n(m[1]), lte: n(m[2]) };
  m = t.match(new RegExp(`(<=|≤|ate|menor ou igual a)\\s*:?\\s*${N}`)); if (m) return { lte: n(m[2]) };
  m = t.match(new RegExp(`(<|inferior(?:es)? a|menor(?:es)? (?:que|do que|de)|abaixo de)\\s*:?\\s*${N}`)); if (m) return { lt: n(m[2]) };
  m = t.match(new RegExp(`(>=|≥|a partir de|maior ou igual a)\\s*:?\\s*${N}`)); if (m) return { gte: n(m[2]) };
  m = t.match(new RegExp(`(>|superior(?:es)? a|maior(?:es)? (?:que|do que|de)|acima de)\\s*:?\\s*${N}`)); if (m) return { gt: n(m[2]) };
  return null;
}

export const describe = r => r.gte != null && r.lte != null ? `${num(r.gte, 2)} a ${num(r.lte, 2)}` : r.lt != null ? `abaixo de ${num(r.lt, 2)}` : r.lte != null ? `até ${num(r.lte, 2)}` : r.gt != null ? `acima de ${num(r.gt, 2)}` : `a partir de ${num(r.gte, 2)}`;
const compare = (v, r) => (r.lt != null && v >= r.lt) || (r.lte != null && v > r.lte) ? 'high' : (r.gt != null && v <= r.gt) || (r.gte != null && v < r.gte) ? 'low' : 'ok';
export const findMarker = name => MARKERS.find(m => fold(m.name) === fold((name || '').trim())) || null;

export function evaluate(item, patient, date) {
  const v = typeof item.value === 'number' ? item.value : parseNum(item.value), mk = findMarker(item.name);
  if (v == null) return { status: 'unknown', text: '' };
  const lab = parseRef(item.ref, mk?.dec);
  if (lab) return { status: compare(v, lab), text: `Referência do laboratório: ${describe(lab)}` };
  if (item.ref?.trim()) return { status: 'unknown', text: 'Compare com a referência escrita pelo laboratório' };
  const age = ageFrom(patient?.birth_date, toDate(date) || new Date()), g = mk?.ref;
  if (g && age >= 20 && unitKey(item.unit || '') === unitKey(mk.unit) && !(g.byAge && age > g.byAge)) {
    const r = g[patient.sex] || (g.lt != null || g.gt != null || g.gte != null ? g : null);
    if (r) return { status: compare(v, r), text: `Referência geral para adultos: ${describe(r)} (${g.src})`, general: true };
  }
  return { status: 'unknown', text: 'Sem referência. Digite a que está no exame' };
}
export const STATUS = { high: 'Acima', low: 'Abaixo', ok: 'Na faixa', unknown: 'Sem referência' };

// Último resultado de cada marcador; devolve os que estão fora da faixa, com a mudança desde o anterior.
export function attention(exams, patient) {
  const by = new Map();
  [...exams].sort((a, b) => String(a.exam_date || '').localeCompare(String(b.exam_date || '')) || String(a.created_at || '').localeCompare(String(b.created_at || '')))
    .forEach(e => (e.results?.items || []).forEach(i => { const k = `${fold(i.name)}|${unitKey(i.unit || '')}`; by.set(k, [...(by.get(k) || []), { ...i, date: e.exam_date, exam: e.id }]); }));
  return [...by.values()].map(l => { const last = l.at(-1), prev = l.at(-2); return { ...last, ...evaluate(last, patient, last.date), prev: prev && prev.date !== last.date ? prev : null }; }).filter(i => i.status === 'high' || i.status === 'low');
}

// Interpreta as linhas de texto de um laudo. Na dúvida deixa em branco em vez de adivinhar.
export function parseReport(lines) {
  const L = lines.map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean), P = L.map(plain), hits = [];
  P.forEach((t, i) => {
    let rest = t;
    for (const m of MARKERS) {
      const x = rest.match(m.re); if (!x) continue;
      // o nome precisa abrir a linha (ou vir após uma sigla curta); evita citações no meio de notas
      if (x.index > 24 || /(?:nota|obs|metodo|observac|interpretac|formula|calculad)/.test(t.slice(0, x.index))) continue;
      hits.push({ m, i, end: x.index + x[0].length }); break;
    }
  });
  const items = [], seen = new Set();
  hits.forEach((h, k) => {
    if (seen.has(h.m.name)) return;
    const stop = Math.min(hits[k + 1]?.i ?? L.length, h.i + 9), seg = [P[h.i].slice(h.end), ...P.slice(h.i + 1, stop)];
    const val = new RegExp(`(^|[^\\d.,/<>a-z])${N}\\s*(${UNITS})(?![a-z])`);
    let row = -1, m = null;
    for (let r = 0; r < seg.length; r++) {
      if (/anterior|historico/.test(seg[r])) break;
      const cut = seg[r].search(/refer|desejav|normal|\bvr\b/), text = cut >= 0 ? seg[r].slice(0, cut) : seg[r];
      m = text.match(val);
      if (m && !new RegExp(`(?:a|ate|-|<|>|inferior a|superior a|menor que|maior que)\\s*$`).test(text.slice(0, m.index + m[1].length)) && unitKey(m[3]) === unitKey(h.m.unit)) { row = r; break; }
      m = null;
      if (cut >= 0) break;
    }
    if (!m) return;
    const value = toNumber(m[2], h.m.dec); if (value == null) return;
    const same = seg[row].slice(m.index + m[0].length), clean = s => s.split(/anterior|historico|metodo|material|nota|liberado|coleta/)[0];
    const find = s => clean(s).match(new RegExp(`(?:${N}\\s*(?:${UNITS})?\\s*(?:a|ate|-|–)\\s*${N})|(?:(?:<=?|>=?|≤|≥|ate|inferior(?:es)? a|menor(?:es)? que|abaixo de|superior(?:es)? a|maior(?:es)? que|acima de|a partir de)\\s*:?\\s*${N})`, 'g')) || [];
    const refs = find(same).length ? find(same) : find(seg.slice(row + 1).join(' \n '));
    // Uma única faixa é segura. Várias (por sexo, idade ou risco) ficam para a nutricionista escolher.
    const ref = refs.length === 1 ? describe(parseRef(refs[0], h.m.dec) || {}) : '';
    items.push({ name: h.m.name, value, unit: h.m.unit, ref: ref.includes('—') ? '' : ref, many: refs.length > 1 });
    seen.add(h.m.name);
  });
  const all = P.join('\n'), d = all.match(/(?:coleta|coletado|colhido|atendimento)[^\d\n]{0,25}(\d{2})\/(\d{2})\/(\d{4})/);
  return { items, date: d && Number(d[2]) <= 12 && Number(d[1]) <= 31 ? `${d[3]}-${d[2]}-${d[1]}` : null };
}
