import { ChevronRight } from 'lucide-react';
import { Food } from '../components/Foods';

export default function More({ go }) {
  return <><div className="page-head"><h1>Mais</h1></div><section className="card flush"><ul className="rows care">{[['modelos', 'pimentao', 'Modelos e receitas', 'Planos, refeições, orientações e receitas prontas'], ['alimentos', 'abacate', 'Tabela TACO', 'Composição de 597 alimentos'], ['calculadora', 'maca', 'Calculadora', 'Energia, IMC e macronutrientes'], ['ajustes', 'tomilho', 'Ajustes', 'Seus dados, foto, valores e cópia de segurança']].map(([k, f, t, s]) => <li key={k}><button onClick={() => go(k)}><Food name={f} size={36} /><span className="grow"><b>{t}</b><small>{s}</small></span><ChevronRight size={18} /></button></li>)}</ul></section></>;
}
