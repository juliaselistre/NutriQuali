import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { Empty, Modal } from './ui';
import { shoppingList, shoppingText, weight } from '../lib/menus';
import { whatsNumber } from '../lib/online';
import { usePdf } from '../lib/usePdf';

export default function ShoppingModal({ plan, patient, onClose }) {
  const [weeks, setWeeks] = useState(1), [pdf, busy] = usePdf(), list = shoppingList(plan, weeks), n = whatsNumber(patient.phone);
  const ready = list.some(s => s.items.some(i => i.ready));
  return <Modal title="Lista de compras" onClose={onClose}><div className="modal-body">
    <div className="seg" role="group" aria-label="Para quanto tempo">{[1, 2, 4].map(w => <button key={w} aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{w === 1 ? '1 semana' : `${w} semanas`}</button>)}</div>
    {list.length ? list.map(s => <section key={s.section} className="shop"><h3>{s.section}</h3><ul>{s.items.map(i => <li key={i.name}><span>{i.name}</span><b>{weight(i.grams)}</b></li>)}</ul></section>) : <Empty title="Plano sem alimentos" text="Monte as refeições para gerar a lista." />}
    {ready && <p className="hint">Os alimentos cozidos, grelhados ou assados estão com o peso já prontos. Carnes perdem peso no preparo, e arroz e feijão ganham. As trocas não entram na lista.</p>}
  </div>{list.length > 0 && <footer>{n && <a className="btn ghost" href={`https://wa.me/${n}?text=${encodeURIComponent(shoppingText(list, patient.full_name.trim().split(/\s+/)[0]))}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}<span className="grow" /><button className="btn" disabled={busy} onClick={() => pdf('shoppingPdf', { list, weeks, patient }, 'lista-de-compras')}><FileDown size={18} />PDF</button></footer>}</Modal>;
}
