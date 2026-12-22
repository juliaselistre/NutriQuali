import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createDb, TABLES } from './db';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ ownerId, children }) {
  const db = useMemo(() => createDb(ownerId), [ownerId]);
  const [data, setData] = useState(null), [profile, setProfile] = useState({}), [error, setError] = useState(''), [toast, setToast] = useState('');
  const timer = useRef();
  const load = useCallback(async () => {
    setError('');
    try {
      const [p, ...lists] = await Promise.all([db.getProfile(), ...TABLES.map(t => db.list(t))]);
      setProfile(p); setData(Object.fromEntries(TABLES.map((t, i) => [t, lists[i]])));
    } catch (e) { console.error(e); setError('Não foi possível carregar os dados. Confira a internet. Se for o primeiro acesso, falta executar o arquivo supabase/schema.sql no Supabase.'); }
  }, [db]);
  useEffect(() => { load(); }, [load]);
  const say = useCallback(msg => { setToast(msg); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 3500); }, []);
  const api = useMemo(() => ({
    db, load, say,
    async save(table, row, id) {
      const saved = id ? await db.update(table, id, row) : await db.insert(table, row);
      setData(d => ({ ...d, [table]: id ? d[table].map(x => x.id === id ? saved : x) : [...d[table], saved] }));
      return saved;
    },
    async remove(table, id) {
      await db.remove(table, id);
      setData(d => {
        const next = { ...d, [table]: d[table].filter(x => x.id !== id) };
        if (table === 'patients') TABLES.slice(1).forEach(t => { next[t] = next[t].filter(x => x.patient_id !== id); });
        return next;
      });
    },
    async saveProfile(p) { setProfile(await db.saveProfile(p)); },
  }), [db, load, say]);
  return <Ctx.Provider value={{ ...api, data, profile, error, toast }}>{children}</Ctx.Provider>;
}

export const ofPatient = (list, id) => list.filter(x => x.patient_id === id);
