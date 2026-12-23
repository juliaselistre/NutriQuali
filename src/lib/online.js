import { fmtDate, fmtTime } from './format';
import { brl, statusOf } from './money';

// Só aceita endereço https; devolve null se não for um link válido.
export function safeLink(text) {
  const t = (text || '').trim(); if (!t) return '';
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`); return u.protocol === 'https:' && u.hostname.includes('.') && !/\s/.test(t) ? u.href : null; } catch { return null; }
}

// Telefone brasileiro com DDD (10 ou 11 dígitos), com ou sem o 55.
export function whatsNumber(phone) {
  const d = (phone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (/^55\d{10,11}$/.test(d)) return d;
  return /^[1-9]\d{9,10}$/.test(d) ? `55${d}` : null;
}

// Monta a conversa do WhatsApp com a mensagem pronta; quem envia é a nutricionista.
function message(patient, profile, body) {
  const n = whatsNumber(patient?.phone); if (!n) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(`Olá, ${patient.full_name.trim().split(/\s+/)[0]}! ${body}${profile.full_name ? `\n\n${profile.full_name}` : ''}`)}`;
}
export const consentLink = (p, pr) => message(p, pr, 'Antes do nosso atendimento on-line, preciso do seu consentimento. Estou enviando o termo em PDF: ele explica como funciona a consulta, os limites do atendimento a distância e o cuidado com os seus dados.\n\nLeia com calma e me pergunte se tiver dúvida. Se concordar, assine o arquivo pelo gov.br e me devolva, ou responda aqui com seu nome completo e a frase: "Li e concordo com o termo".');
export const chargeLink = (x, p, pr) => message(p, pr, `${statusOf(x) === 'late' ? 'Tudo bem? Vi aqui que ficou em aberto o pagamento' : 'Passando para lembrar do pagamento'} de ${brl(x.amount)} (${x.description}), com vencimento em ${fmtDate(x.due_date)}.${pr.pix_key ? `\n\nChave Pix: ${pr.pix_key}` : ''}\n\nSe já pagou, pode desconsiderar e me mandar o comprovante.`);
export const backLink = (p, pr) => message(p, pr, 'Tudo bem? Faz um tempinho que não conversamos e queria saber como você está. Se quiser retomar o acompanhamento, me diga os melhores dias e horários que eu vejo um espaço para você.');
export const QUESTIONS = ['O que você espera do acompanhamento?', 'Tem alguma doença, alergia ou intolerância?', 'Toma algum medicamento, vitamina ou suplemento?', 'Como funciona seu intestino?', 'Quantas horas costuma dormir?', 'Quanto de água bebe por dia?', 'Faz atividade física? Qual e quantas vezes por semana?', 'O que você comeu ontem, do acordar ao dormir, com horários?', 'O que você não come de jeito nenhum?', 'Fez exames de sangue nos últimos 6 meses? Se sim, me envie o PDF.'];
export const questionsLink = (p, pr) => message(p, pr, `Para aproveitarmos melhor a primeira consulta, me responda estas perguntas quando puder. Pode ser por texto ou áudio, e só o que se sentir à vontade:\n\n${QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')}`);

export function measuresLink(patient, profile) {
  const n = whatsNumber(patient?.phone); if (!n) return null;
  const text = `Olá, ${patient.full_name.trim().split(/\s+/)[0]}! Antes da nossa próxima consulta, me envie por favor suas medidas: peso, cintura, quadril, braço e coxa. O guia em PDF que estou mandando mostra como medir em casa.${profile.full_name ? `\n\n${profile.full_name}` : ''}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

// Leva só os combinados e o próximo horário; nunca a conduta nem a anamnese.
export function dealsLink(consultation, next, patient, profile) {
  const n = whatsNumber(patient?.phone), deals = consultation.anamnesis?.agreements || []; if (!n || !deals.length) return null;
  const text = `Olá, ${patient.full_name.trim().split(/\s+/)[0]}! Estes são os combinados da nossa consulta de ${fmtDate(consultation.occurred_at)}:\n\n${deals.map(d => `• ${d}`).join('\n')}${next ? `\n\nPróxima consulta: ${fmtDate(next.occurred_at)}, às ${fmtTime(next.occurred_at)}.` : ''}${profile.full_name ? `\n\n${profile.full_name}` : ''}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export function inviteLink(consultation, patient, profile) {
  const n = whatsNumber(patient?.phone); if (!n) return null;
  const link = safeLink(consultation.meeting_url), first = patient.full_name.trim().split(/\s+/)[0];
  const text = `Olá, ${first}! Sua consulta on-line${profile.full_name ? ` com ${profile.full_name}` : ''} está marcada para ${fmtDate(consultation.occurred_at)}, às ${fmtTime(consultation.occurred_at)}.${link ? `\n\nLink da videochamada: ${link}` : ''}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
