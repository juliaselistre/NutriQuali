import { isoDate, toDate } from './format';

export const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const METHODS = ['Pix', 'Cartão de crédito', 'Cartão de débito', 'Boleto', 'Dinheiro', 'Transferência'];
export const statusOf = (p, today = isoDate()) => p.paid_at ? 'paid' : p.due_date < today ? 'late' : 'open';

// Divide em centavos; a sobra vai para as primeiras parcelas, e a soma bate com o total.
export function split(total, n) {
  const c = Math.round(total * 100), base = Math.floor(c / n), extra = c - base * n;
  return Array.from({ length: n }, (_, i) => (base + (i < extra ? 1 : 0)) / 100);
}
// Mesmo dia nos meses seguintes; em mês mais curto, o último dia.
export function addMonths(date, n) {
  const d = toDate(date), last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return isoDate(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last)));
}
const total = l => Math.round(l.reduce((t, p) => t + Number(p.amount) * 100, 0)) / 100;
export function monthSummary(payments, month, today = isoDate()) {
  return {
    received: total(payments.filter(p => p.paid_at?.startsWith(month))),
    open: total(payments.filter(p => statusOf(p, today) === 'open' && p.due_date.startsWith(month))),
    late: total(payments.filter(p => statusOf(p, today) === 'late')),
  };
}
// Consultas contratadas em pacotes menos as realizadas desde o primeiro pacote.
export function packageUse(payments, consultations) {
  const packs = payments.filter(p => p.sessions > 0); if (!packs.length) return null;
  const start = packs.map(p => p.issued_at).sort()[0], bought = packs.reduce((t, p) => t + p.sessions, 0);
  const used = consultations.filter(c => c.status === 'done' && isoDate(toDate(c.occurred_at)) >= start).length;
  return { bought, used, left: bought - used };
}
