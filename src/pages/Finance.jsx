import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import { Empty } from '../components/ui';
import { PaymentForm, PaymentList } from '../components/Payments';
import { addMonths, brl, monthSummary, statusOf } from '../lib/money';
import { isoDate, toDate } from '../lib/format';

export default function Finance({ startNew }) {
  const { data } = useStore(), [month, setMonth] = useState(isoDate().slice(0, 7)), [tab, setTab] = useState('mes'), [add, setAdd] = useState(startNew);
  const s = monthSummary(data.payments, month), late = data.payments.filter(p => statusOf(p) === 'late').sort((a, b) => a.due_date.localeCompare(b.due_date));
  const list = tab === 'atraso' ? late : data.payments.filter(p => p.due_date.startsWith(month) || p.paid_at?.startsWith(month)).sort((a, b) => a.due_date.localeCompare(b.due_date)), turn = n => setMonth(addMonths(`${month}-01`, n).slice(0, 7));
  return <><div className="page-head"><h1>Financeiro</h1><button className="btn" onClick={() => setAdd(true)}><Plus size={18} />Cobrança</button></div>
    <div className="month"><button className="icon-btn" aria-label="Mês anterior" onClick={() => turn(-1)}><ChevronLeft /></button><b>{toDate(`${month}-15`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b><button className="icon-btn" aria-label="Próximo mês" onClick={() => turn(1)}><ChevronRight /></button></div>
    <dl className="stats money"><div><dt>Recebido no mês</dt><dd>{brl(s.received)}</dd></div><div><dt>A receber no mês</dt><dd>{brl(s.open)}</dd></div><div><dt>Atrasado, no total</dt><dd>{brl(s.late)}</dd></div></dl>
    <div className="toolbar"><div className="seg" role="group" aria-label="Mostrar">{[['mes', 'Do mês'], ['atraso', `Atrasados${late.length ? ` (${late.length})` : ''}`]].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div></div>
    <section className="card">{list.length ? <PaymentList list={list} /> : <Empty title={tab === 'atraso' ? 'Ninguém em atraso' : 'Nenhuma cobrança neste mês'} text={tab === 'atraso' ? '' : 'Registre uma consulta avulsa, um pacote ou um pagamento parcelado.'} />}</section>
    <p className="hint">Controle para organização da nutricionista. Não emite nota fiscal nem recibo.</p>{add && <PaymentForm onClose={() => setAdd(false)} />}</>;
}
