import { expect, test } from 'vitest';
import { attention, evaluate, parseRef, parseReport } from '../src/lib/exams';

const ana = { sex: 'female', birth_date: '1980-01-01' };
const it = (name, value, unit, ref = '') => ({ name, value, unit, ref });
const st = (...a) => evaluate(it(...a), ana, '2026-12-01').status;

test('faixas escritas de várias formas', () => {
  expect(parseRef('70 a 99 mg/dL')).toEqual({ gte: 70, lte: 99 }); expect(parseRef('13,0 - 17,0')).toEqual({ gte: 13, lte: 17 });
  expect(parseRef('Inferior a 150')).toEqual({ lt: 150 }); expect(parseRef('até 5,6 %')).toEqual({ lte: 5.6 });
  expect(parseRef('superior a 40')).toEqual({ gt: 40 }); expect(parseRef('≥ 20')).toEqual({ gte: 20 }); expect(parseRef('vide laudo')).toBeNull();
});
test('a referência do laboratório vale mais que a geral', () => {
  expect(st('Glicemia de jejum', 102, 'mg/dL', '70 a 110')).toBe('ok'); expect(st('Glicemia de jejum', 102, 'mg/dL')).toBe('high'); expect(st('Glicemia de jejum', 99, 'mg/dL')).toBe('ok');
  expect(st('Hemoglobina glicada', 5.7, '%')).toBe('high'); expect(st('HDL', 38, 'mg/dL')).toBe('low'); expect(st('Vitamina D', 20, 'ng/mL')).toBe('ok');
  expect(st('Hemoglobina', 12.4, 'g/dL')).toBe('ok'); expect(evaluate(it('Hemoglobina', 12.4, 'g/dL'), { ...ana, sex: 'male' }).status).toBe('low');
});
test('sem base segura não classifica', () => {
  expect(st('TSH', 9, 'µUI/mL')).toBe('unknown'); expect(st('Glicemia de jejum', 6, 'mmol/L')).toBe('unknown'); expect(st('Glicemia de jejum', 120, 'mg/dL', 'ver laudo')).toBe('unknown');
  expect(evaluate(it('Glicemia de jejum', 120, 'mg/dL'), { sex: 'female', birth_date: null }).status).toBe('unknown');
  expect(evaluate(it('Glicemia de jejum', 120, 'mg/dL'), { sex: 'female', birth_date: '2018-01-01' }).status).toBe('unknown');
});
test('laudo com nome, resultado e referência em linhas separadas', () => {
  const r = parseReport(['Paciente: Teste', 'Data da coleta: 10/12/2026', 'GLICOSE, DOSAGEM EM SORO', 'Resultado: 106 mg/dL', 'Valores de referência: 70 a 99 mg/dL', 'Resultados anteriores: 98 mg/dL', 'HEMOGLOBINA GLICADA (HbA1c)', 'Resultado: 5,9 %', 'Glicose média estimada: 123 mg/dL', 'Referência: inferior a 5,7 %', 'TSH - HORMÔNIO TIREOESTIMULANTE', '2,345 µUI/mL', 'Referência: 0,400 a 4,000 µUI/mL']);
  expect(r.date).toBe('2026-12-10');
  expect(r.items.map(i => [i.name, i.value, i.ref])).toEqual([['Glicemia de jejum', 106, '70 a 99'], ['Hemoglobina glicada', 5.9, 'abaixo de 5,7'], ['TSH', 2.345, '0,4 a 4']]);
});
test('laudo em tabela, com lipídios e várias faixas', () => {
  const r = parseReport(['EXAME RESULTADO UNIDADE REFERÊNCIA', 'Colesterol total 212 mg/dL Inferior a 190', 'Colesterol HDL 38 mg/dL Superior a 40', 'Colesterol VLDL 30 mg/dL', 'Colesterol LDL 144 mg/dL Baixo risco: < 130 Alto risco: < 70', 'Triglicerídeos 1.250 mg/dL < 150', 'Hemoglobina 11,8 g/dL 12,0 a 16,0', 'Hemoglobina corpuscular média 29 pg 27 a 32', 'Ferritina 12,5 ng/mL', 'Nota: a glicose 200 mg/dL é exemplo']);
  expect(Object.fromEntries(r.items.map(i => [i.name, [i.value, i.ref]]))).toEqual({ 'Colesterol total': [212, 'abaixo de 190'], HDL: [38, 'acima de 40'], VLDL: [30, ''], LDL: [144, ''], Triglicerídeos: [1250, 'abaixo de 150'], Hemoglobina: [11.8, '12 a 16'], Ferritina: [12.5, ''] });
});
test('pontos de atenção usam o resultado mais recente', () => {
  const e = (d, v) => ({ id: d, exam_date: d, results: { items: [it('Glicemia de jejum', v, 'mg/dL'), it('Vitamina D', v / 5, 'ng/mL')] } });
  const a = attention([e('2026-06-01', 118), e('2026-01-01', 90)], ana);
  expect(a.map(x => [x.name, x.status, x.prev?.value])).toEqual([['Glicemia de jejum', 'high', 90]]);
  expect(attention([e('2026-01-01', 118), e('2026-06-01', 95)], ana).map(x => x.name)).toEqual(['Vitamina D']);
});
