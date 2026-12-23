import { supabase } from './supabase';
import { demoTables } from './demo';

export const isDemo = import.meta.env.VITE_DEMO === '1';
export const TABLES = ['patients', 'consultations', 'body_assessments', 'exams', 'meal_plans', 'energy_calculations', 'payments', 'library'];
const uid = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const MAX_FILE = 10 * 1024 * 1024;
const TYPES = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export function checkFile(file) {
  if (!TYPES[file.type]) return 'Use um arquivo PDF, JPG, PNG ou WebP.';
  if (file.size > MAX_FILE) return 'O arquivo passa de 10 MB.';
  return '';
}

// O projeto Supabase é dividido com outro sistema; as tabelas deste levam o prefixo nutri_.
function supabaseDb(ownerId) {
  const must = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async list(table) {
      const all = [];
      for (let from = 0; ; from += 1000) {
        const rows = must(await supabase.from(`nutri_${table}`).select('*').order('id').range(from, from + 999));
        all.push(...rows);
        if (rows.length < 1000) return all;
      }
    },
    async insert(table, row) { return must(await supabase.from(`nutri_${table}`).insert({ ...row, owner_id: ownerId }).select().single()); },
    async update(table, id, row) { return must(await supabase.from(`nutri_${table}`).update(row).eq('id', id).select().single()); },
    async remove(table, id) { must(await supabase.from(`nutri_${table}`).delete().eq('id', id)); },
    async getProfile() { return must(await supabase.from('nutri_professional_profiles').select('*').maybeSingle()) || {}; },
    async saveProfile(p) { return must(await supabase.from('nutri_professional_profiles').upsert({ ...p, owner_id: ownerId }).select().single()); },
    async upload(patientId, file) {
      const path = `${ownerId}/${patientId}/${uid()}.${TYPES[file.type]}`;
      must(await supabase.storage.from('nutri-exams').upload(path, file, { contentType: file.type }));
      return path;
    },
    async fileUrl(path) { return must(await supabase.storage.from('nutri-exams').createSignedUrl(path, 120)).signedUrl; },
    async removeFiles(paths) { if (paths.length) must(await supabase.storage.from('nutri-exams').remove(paths)); },
  };
}

// Versão de teste: começa vazia e guarda tudo só neste navegador.
const KEY = 'nutriquali-teste-v1';
const blank = () => ({ profile: { full_name: 'Aline Oliveira', crn: '12706P', phone: '', email: '', photo: globalThis.__FOTO_PERFIL__ || '' }, ...Object.fromEntries(TABLES.map(t => [t, []])) });
function stored() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (!s) return blank();
    const base = blank(), filled = Object.fromEntries(Object.entries(s.profile || {}).filter(([k, v]) => v || k === 'photo'));
    return { ...base, ...s, profile: { ...base.profile, ...filled } }; } catch { return blank(); }
}

function demoDb() {
  const sample = import.meta.env.VITE_SAMPLE === '1';
  const t = sample ? demoTables() : stored();
  const keep = () => { if (!sample) try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* segue só na memória */ } };
  const files = new Map();
  const clone = v => JSON.parse(JSON.stringify(v));
  return {
    async clear() { Object.assign(t, blank()); files.clear(); keep(); },
    async list(table) { return clone(t[table]); },
    async insert(table, row) { const r = { id: uid(), created_at: new Date().toISOString(), ...clone(row) }; t[table].push(r); keep(); return clone(r); },
    async update(table, id, row) { const r = t[table].find(x => x.id === id); Object.assign(r, clone(row)); keep(); return clone(r); },
    async remove(table, id) {
      t[table] = t[table].filter(x => x.id !== id);
      if (table === 'patients') TABLES.slice(1).forEach(k => { t[k] = t[k].filter(x => x.patient_id !== id); });
      keep();
    },
    async getProfile() { return clone(t.profile); },
    async saveProfile(p) { t.profile = clone(p); keep(); return clone(p); },
    async upload(_p, file) { const k = uid(); files.set(k, URL.createObjectURL(file)); return k; },
    async fileUrl(k) { if (!files.has(k)) throw new Error('arquivo não guardado na versão de teste'); return files.get(k); },
    async removeFiles(ps) { ps.forEach(p => files.delete(p)); },
  };
}

export const createDb = ownerId => isDemo ? demoDb() : supabaseDb(ownerId);
