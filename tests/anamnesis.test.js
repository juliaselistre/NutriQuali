import { expect, test } from 'vitest';
import { answers, clean, FIRST, RETURN } from '../src/lib/anamnesis';
import { dealsLink } from '../src/lib/online';

test('guarda só o que foi respondido', () => {
  expect(clean({ complaint: '  Cansaço ', water: '', symptoms: [], agreements: ['Beber água', ' '], recall: [{ meal: 'Almoço', time: '12:00', text: 'Arroz' }, { meal: 'Tarde', time: '', text: '' }] })).toEqual({ complaint: 'Cansaço', agreements: ['Beber água'], recall: [{ meal: 'Almoço', time: '12:00', text: 'Arroz' }] });
});
test('mostra as respostas em texto, inclusive as antigas', () => {
  expect(answers({ kind: 'Primeira consulta', anamnesis: { recall: 'Pão e café', symptoms: ['Gases', 'Azia ou refluxo'] } }).map(x => x[2])).toEqual(['Gases, Azia ou refluxo', 'Pão e café']);
  expect(answers({ kind: 'Retorno', anamnesis: { recall: [{ meal: 'Almoço', time: '12:00', text: 'Arroz' }] } })[0][2]).toBe('Almoço, 12h00: Arroz');
});
test('perguntas sem chave repetida em cada questionário', () => { for (const q of [FIRST, RETURN]) { const k = q.flatMap(([, f]) => f.map(x => x.key)); expect(new Set(k).size).toBe(k.length); } });
test('mensagem ao paciente não leva dados clínicos', () => {
  const t = new URL(dealsLink({ occurred_at: '2026-12-22T15:00:00Z', clinical_notes: 'SEGREDO', anamnesis: { agreements: ['Beber água'], history: 'SEGREDO' } }, null, { full_name: 'Ana', phone: '51999990000' }, {})).searchParams.get('text');
  expect(t).toContain('• Beber água'); expect(t).not.toContain('SEGREDO');
});
