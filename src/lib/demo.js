// Pacientes fictícios, usados só nos testes das telas (npm run build:amostra).
import { isoDate } from './format';
import { FOODS, per100 } from './taco';

const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return isoDate(d); };
const soon = off => day(off).replace(/^\d{4}/, '2001');
const at = (offset, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(h, m, 0, 0); return d.toISOString(); };
const item = (id, grams, measure) => { const f = FOODS.find(x => x.id === id); return { id: `i${id}-${grams}`, foodId: id, name: f.name, grams, measure, per100: per100(f) }; };
const find = (...names) => names.map(n => FOODS.find(f => f.name === n)?.id);

export function demoTables() {
  const [arroz, feijao, frango, alface, tomate, azeite, banana, aveia, pao, ovo, maca, castanha, mamao, brocolis, batata] = find(
    'Arroz, integral, cozido', 'Feijão, carioca, cozido', 'Frango, peito, sem pele, grelhado', 'Alface, crespa, crua', 'Tomate, com semente, cru',
    'Azeite, de oliva, extra virgem', 'Banana, prata, crua', 'Aveia, flocos, crua', 'Pão, trigo, forma, integral', 'Ovo, de galinha, inteiro, cozido/10minutos',
    'Maçã, Fuji, com casca, crua', 'Castanha-do-Brasil, crua', 'Mamão, Papaia, cru', 'Brócolis, cozido', 'Batata, doce, cozida');
  const P = (id, full_name, birth_date, sex, goals, extra = {}) => ({ id, full_name, birth_date, sex, goals, phone: '(11) 90000-0000', email: '', allergies: '', restrictions: '', notes: '', active: true, consent_at: day(-90), created_at: at(-100, 9), ...extra });
  const A = (id, patient_id, off, weight_kg, height_cm, w, h, folds, muscle) => ({ id, patient_id, measured_at: day(off), weight_kg, height_cm, waist_cm: w, hip_cm: h, circumferences: { arm: 30, thigh: 56 }, skinfolds: folds || {}, body_fat_pct: folds ? { a1: 34.2, a2: 32.9, a3: 31.5, a4: 30.1 }[id] ?? null : null, body_fat_method: folds ? 'Bioimpedância' : null, muscle_mass_kg: muscle ?? null, notes: '' });
  const C = (id, patient_id, occurred_at, status, kind, anamnesis = {}, clinical_notes = '') => ({ id, patient_id, occurred_at, status, kind, anamnesis, clinical_notes });
  return {
    profile: { full_name: 'Nutricionista Exemplo', crn: '', phone: '', email: '' },
    patients: [
      P('p1', 'Marina Exemplo Duarte', '1988-04-12', 'female', 'Reduzir gordura corporal e ganhar disposição', { allergies: 'Camarão', restrictions: 'Baixa lactose' }),
      P('p2', 'Rafael Exemplo Nunes', '1995-09-30', 'male', 'Ganho de massa muscular'),
      P('p3', 'Célia Exemplo Prado', '1957-01-22', 'female', 'Controle glicêmico', { restrictions: 'Evitar açúcar adicionado' }),
      P('p4', 'Tiago Exemplo Moura', '1979-11-05', 'male', 'Reeducação alimentar'),
      P('p5', 'Bruna Exemplo Leal', soon(3), 'female', 'Alimentação vegetariana equilibrada', { restrictions: 'Vegetariana', consent_at: null }),
      P('p6', 'Otávio Exemplo Reis', '1984-02-09', 'male', 'Acompanhamento concluído', { active: false }),
    ],
    payments: [{ id: 'y1', patient_id: 'p1', description: 'Pacote de 4 consultas', amount: 600, due_date: day(-96), paid_at: day(-96), method: 'Pix', sessions: 4, issued_at: day(-96) }, { id: 'y2', patient_id: 'p2', description: 'Consulta', amount: 180, due_date: day(-8), paid_at: null, method: 'Pix', sessions: null, issued_at: day(-40) }],
    library: [],
    consultations: [
      C('c1', 'p1', at(-96, 9), 'done', 'Primeira consulta', { complaint: 'Cansaço no fim da tarde', habits: 'Pula o café da manhã 3 vezes por semana', water: 'Menos de 1 litro', sleep: '6 a 7 horas', activity: '1 a 2 vezes por semana', bowel: 'Todo dia' }, 'Combinado incluir café da manhã e fracionar refeições.'),
      C('c2', 'p1', at(-64, 9), 'done', 'Retorno', { water: '1,5 litro', activity: 'Caminhada 3x por semana' }, 'Boa adesão. Relata mais disposição pela manhã.'),
      C('c3', 'p1', at(-32, 9), 'done', 'Retorno', { water: '1 a 2 litros', adherence: 'Mais ou menos', agreements: ['Tomar café da manhã todos os dias', 'Levar uma fruta para o trabalho'] }, 'Ajustado o jantar.'),
      C('c4', 'p2', at(-40, 14), 'done', 'Primeira consulta', { habits: 'Come fora no almoço', activity: 'Musculação 5x por semana' }, ''),
      C('c5', 'p3', at(-20, 10, 30), 'done', 'Primeira consulta', {}, 'Trazer exames no retorno.'),
      C('c6', 'p4', at(-118, 16), 'done', 'Primeira consulta', {}, ''),
      C('c7', 'p5', at(-12, 11), 'done', 'Primeira consulta', {}, ''),
      C('c8', 'p6', at(-150, 11), 'done', 'Alta', {}, ''),
      C('s0', 'p2', at(-1, 14, 30), 'scheduled', 'Retorno'),
      { ...C('s1', 'p1', at(0, 23, 30), 'scheduled', 'Retorno'), meeting_url: 'https://meet.google.com/exemplo' },
      C('s2', 'p3', at(1, 10), 'scheduled', 'Retorno'),
      C('s3', 'p2', at(3, 14, 30), 'scheduled', 'Retorno'),
    ],
    body_assessments: [
      A('a1', 'p1', -96, 78.4, 165, 92, 108, { triceps: 26, suprailiac: 28, thigh: 34 }, 26.1),
      A('a2', 'p1', -64, 76.6, 165, 89.5, 107, { triceps: 25, suprailiac: 26, thigh: 33 }, 26.2),
      A('a3', 'p1', -32, 74.9, 165, 87, 105.5, { triceps: 23, suprailiac: 24, thigh: 31 }, 26.4),
      A('a4', 'p1', -2, 73.1, 165, 85, 104, { triceps: 22, suprailiac: 22, thigh: 30 }, 26.7),
      A('a5', 'p2', -40, 71.2, 178, 80, 95),
      A('a6', 'p2', -8, 72.6, 178, 80, 96),
      A('a7', 'p3', -20, 68, 156, 94, 103),
      A('a8', 'p5', -12, 57.3, 162, 70, 96),
    ],
    exams: [
      { id: 'e1', patient_id: 'p3', exam_date: day(-110), title: 'Exames de rotina', file_path: null, notes: '', results: { items: [{ name: 'Glicemia de jejum', value: 118, unit: 'mg/dL', ref: '' }, { name: 'Vitamina D', value: 22, unit: 'ng/mL', ref: '' }] } },
      { id: 'e2', patient_id: 'p3', exam_date: day(-22), title: 'Exames de acompanhamento', file_path: null, notes: '', results: { items: [{ name: 'Glicemia de jejum', value: 106, unit: 'mg/dL', ref: '' }, { name: 'Vitamina D', value: 31, unit: 'ng/mL', ref: '' }] } },
    ],
    meal_plans: [{
      id: 'm1', patient_id: 'p1', title: 'Plano de manutenção leve', status: 'active', start_date: day(-32), end_date: null, energy_kcal: 1650,
      macro_targets: { p: 25, c: 45, f: 30, calc_id: 'k1' }, guidance: 'Beber água ao longo do dia.\nPreferir alimentos frescos nas feiras do bairro.', created_at: at(-32, 10),
      meals: [
        { id: 'r1', name: 'Café da manhã', time: '07:30', notes: '', items: [item(pao, 50, '2 fatias'), item(ovo, 100, '2 unidades'), item(mamao, 140, '1/2 unidade')] },
        { id: 'r2', name: 'Lanche da manhã', time: '10:00', notes: '', items: [item(maca, 130, '1 unidade'), item(castanha, 8, '2 unidades')] },
        { id: 'r3', name: 'Almoço', time: '12:30', notes: 'Pode trocar o frango por peixe grelhado.', items: [item(arroz, 125, '5 colheres de sopa'), item(feijao, 100, '1 concha'), item(frango, 120, '1 filé médio'), item(alface, 40, 'à vontade'), item(tomate, 80, '4 fatias'), item(azeite, 8, '1 colher de sopa')] },
        { id: 'r4', name: 'Lanche da tarde', time: '16:00', notes: '', items: [item(banana, 75, '1 unidade'), item(aveia, 20, '2 colheres de sopa')] },
        { id: 'r5', name: 'Jantar', time: '19:30', notes: '', items: [item(batata, 150, '1 unidade média'), item(frango, 100, '1 filé pequeno'), item(brocolis, 100, '1 xícara'), item(azeite, 5, '1 colher de chá')] },
      ],
    }],
    energy_calculations: [{ id: 'k1', patient_id: 'p1', calculated_at: day(-32), created_at: at(-32, 9, 30), inputs: { p: 25, c: 45, f: 30 }, results: { geb: 1429, get: 1965, vet: 1650, bmi: 27.5, macros: { p: 103, c: 186, f: 55 } } }],
  };
}
