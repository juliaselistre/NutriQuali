export const pad = n => String(n).padStart(2, '0');
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isoTime = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
// Datas sem hora são lidas no fuso local, para não voltar um dia.
export const toDate = v => !v ? null : v instanceof Date ? v : /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(`${v}T12:00:00`) : new Date(v);
export const fmtDate = v => v ? toDate(v).toLocaleDateString('pt-BR') : '—';
export const fmtShort = v => v ? toDate(v).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '') : '—';
export const fmtTime = v => v ? isoTime(toDate(v)).replace(':', 'h') : '';
export const num = (v, d = 1) => v == null || Number.isNaN(Number(v)) ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: d });
export const parseNum = v => {
  if (v == null || v === '') return null;
  const s = String(v).trim();
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(n) ? n : null;
};
export const toInput = v => v == null ? '' : String(v).replace('.', ',');
export function ageFrom(birth, at = new Date()) {
  const b = toDate(birth); if (!b) return null;
  let a = at.getFullYear() - b.getFullYear();
  if (at.getMonth() < b.getMonth() || (at.getMonth() === b.getMonth() && at.getDate() < b.getDate())) a--;
  return a >= 0 ? a : null;
}
export const fold = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const initials = n => (n || '?').trim().split(/\s+/).filter((_, i, a) => i === 0 || i === a.length - 1).map(w => w[0]).join('').toUpperCase();
export const SEX = { female: 'Feminino', male: 'Masculino', other: 'Outro' };
export const crnText = p => p?.crn ? `CRN${p.crn_region ? `-${p.crn_region}` : ''} ${p.crn}` : '';
export const byDate = key => (a, b) => String(a[key] || '').localeCompare(String(b[key] || ''));
