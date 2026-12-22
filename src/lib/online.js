import { fmtDate, fmtTime } from './format';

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
