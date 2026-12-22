// Perguntas da consulta. Para mudar o questionário, basta editar esta lista.
// tipo: 'texto' (padrão), 'linha', 'um' (escolha única), 'varios', 'recordatorio'
const F = (key, label, type = 'texto', options, extra = {}) => ({ key, label, type, options, ...extra });
const SYMPTOMS = ['Azia ou refluxo', 'Gases', 'Estufamento', 'Prisão de ventre', 'Diarreia', 'Dor abdominal', 'Náusea', 'Nenhum'];
const WATER = ['Menos de 1 litro', '1 a 2 litros', 'Mais de 2 litros'];
const BOWEL = ['Todo dia', 'Dia sim, dia não', 'Menos de 3 vezes por semana', 'Irregular'];
const SLEEP = ['Menos de 6 horas', '6 a 7 horas', '8 horas ou mais'];
const MOVE = ['Não pratica', '1 a 2 vezes por semana', '3 a 4 vezes por semana', '5 vezes ou mais'];

const recall = F('recall', 'O que comeu ontem, do acordar ao dormir', 'recordatorio');
export const FIRST = [
  ['Motivo', [F('complaint', 'O que trouxe você à consulta?'), F('expectation', 'O que espera alcançar?'), F('past_diets', 'Já fez acompanhamento ou dieta antes? Como foi?')]],
  ['Saúde', [F('history', 'Doenças ou diagnósticos'), F('family', 'Histórico na família'), F('surgeries', 'Cirurgias ou internações'), F('medication', 'Medicamentos em uso'), F('supplements', 'Suplementos e vitaminas'), F('cycle', 'Ciclo menstrual, gestação ou amamentação', 'texto', null, { only: 'female' })]],
  ['Digestão', [F('bowel', 'Funcionamento do intestino', 'um', BOWEL), F('symptoms', 'Sintomas frequentes', 'varios', SYMPTOMS), F('digestion_notes', 'Observações', 'linha')]],
  ['Alimentação', [F('meals_count', 'Refeições por dia', 'um', ['1 a 2', '3', '4 a 5', '6 ou mais']), F('cooks', 'Quem prepara a comida?', 'varios', ['O paciente', 'Família', 'Marmita pronta', 'Restaurante', 'Delivery']), F('pace', 'Come', 'um', ['Devagar', 'Normal', 'Rápido']), F('water', 'Água por dia', 'um', WATER), F('drinks', 'Refrigerante, suco ou bebida adoçada', 'um', ['Não toma', 'Às vezes', 'Todo dia']), F('preferences', 'Do que gosta e não abre mão?'), F('dislikes', 'O que não come de jeito nenhum?'), F('habits', 'Horários de mais fome, beliscos e fim de semana'), F('relationship', 'Como é a relação com a comida e com o corpo?', 'texto', null, { hint: 'Pergunta aberta. Se surgir sofrimento, culpa ou compensação, considere encaminhar para atendimento especializado.' })]],
  ['Rotina', [F('work', 'Trabalho e horários'), F('sleep', 'Sono', 'um', SLEEP), F('sleep_quality', 'Acorda descansado?', 'um', ['Sim', 'Às vezes', 'Não']), F('activity', 'Atividade física', 'um', MOVE), F('activity_notes', 'Qual atividade e em que horário?', 'linha'), F('alcohol', 'Bebida alcoólica', 'um', ['Não bebe', 'Socialmente', 'Toda semana']), F('smoking', 'Cigarro', 'um', ['Não fuma', 'Parou', 'Fuma']), F('lifestyle', 'Estresse e outras observações')]],
  ['Recordatório de 24 horas', [recall]],
];
export const RETURN = [
  ['Como foi', [F('progress', 'Como foi desde a última consulta?'), F('adherence', 'Seguir o plano foi', 'um', ['Fácil', 'Mais ou menos', 'Difícil']), F('difficulties', 'O que atrapalhou?'), F('wins', 'O que funcionou bem?')]],
  ['Mudanças', [F('symptoms', 'Sintomas', 'varios', SYMPTOMS), F('bowel', 'Intestino', 'um', BOWEL), F('water', 'Água por dia', 'um', WATER), F('sleep', 'Sono', 'um', SLEEP), F('activity', 'Atividade física', 'um', MOVE), F('medication', 'Mudou algum medicamento ou suplemento?')]],
  ['Recordatório de 24 horas', [recall]],
];
export const isReturn = kind => ['Retorno', 'Reavaliação', 'Alta'].includes(kind);
export const RECALL_MEALS = ['Ao acordar', 'Café da manhã', 'Meio da manhã', 'Almoço', 'Tarde', 'Jantar', 'Antes de dormir'];

export const hasValue = v => Array.isArray(v) ? v.some(x => typeof x === 'string' ? x.trim() : x?.text?.trim()) : Boolean(v?.trim?.());
export const clean = a => Object.fromEntries(Object.entries(a).filter(([, v]) => hasValue(v)).map(([k, v]) => [k, Array.isArray(v) ? v.filter(x => hasValue([x])) : v.trim()]));

const ALL = [...FIRST, ...RETURN].flatMap(([, f]) => f);
const asText = v => Array.isArray(v) ? v.map(x => typeof x === 'string' ? x : `${x.meal}${x.time ? `, ${x.time.replace(':', 'h')}` : ''}: ${x.text}`).join(typeof v[0] === 'string' ? ', ' : '\n') : v;
// Respostas preenchidas, na ordem do questionário certo para o tipo de consulta.
export function answers(c) {
  const order = [...(isReturn(c.kind) ? RETURN : FIRST).flatMap(([, f]) => f), ...ALL], seen = new Set();
  return order.filter(f => !seen.has(f.key) && seen.add(f.key) && hasValue(c.anamnesis?.[f.key])).map(f => [f.key, f.label, asText(c.anamnesis[f.key])]);
}
