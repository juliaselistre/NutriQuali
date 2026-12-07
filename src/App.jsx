import { useMemo, useState } from 'react';
import { Activity, Apple, ArrowDownRight, ArrowUpRight, Bell, CalendarDays, ChevronDown, ClipboardList, FileText, HeartPulse, LayoutDashboard, Plus, Search, Settings, ShieldCheck, Users, Utensils, Weight } from 'lucide-react';
import { calculateBmi, calculateEnergy, calculateMacros, mifflinStJeor } from './lib/nutrition';

const nav = [
  { label: 'Visão geral', icon: LayoutDashboard },
  { label: 'Pacientes', icon: Users },
  { label: 'Consultas e prontuários', icon: ClipboardList },
  { label: 'Avaliação nutricional', icon: Weight },
  { label: 'Planos alimentares', icon: Utensils },
  { label: 'Exames', icon: FileText },
];
const demoPatients = [
  { name: 'Nenhum paciente cadastrado', detail: 'Quando o ambiente seguro estiver configurado, seus pacientes aparecerão aqui.', status: 'Comece por aqui' }
];

function Metric({ title, value, note, icon: Icon }) {
  return <article className="metric"><div className="metric-top"><span>{title}</span><span className="metric-icon"><Icon size={18}/></span></div><strong>{value}</strong><small>{note}</small></article>;
}

export default function App() {
  const [active, setActive] = useState('Visão geral');
  const [showCalc, setShowCalc] = useState(false);
  const [weight, setWeight] = useState('70');
  const [height, setHeight] = useState('165');
  const [age, setAge] = useState('30');
  const [sex, setSex] = useState('female');
  const [factor, setFactor] = useState('1.2');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const energy = useMemo(() => {
    const geb = mifflinStJeor({ sex, weightKg: Number(weight), heightCm: Number(height), age: Number(age) });
    const get = calculateEnergy({ geb, activityFactor: Number(factor) });
    return { geb, get, macros: calculateMacros({ kcal: get }) };
  }, [weight, height, age, sex, factor]);

  const pageTitle = active === 'Visão geral' ? 'Bom dia! 👋' : active;
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Apple size={22}/></div><div><b>NutriQuali</b><small>GESTÃO NUTRICIONAL</small></div></div>
      <div className="workspace"><span className="avatar">N</span><span>Consultório</span><ChevronDown size={15}/></div>
      <p className="nav-label">MENU PRINCIPAL</p>
      <nav>{nav.map(({label, icon: Icon}) => <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => setActive(label)}><Icon size={18}/>{label}</button>)}</nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={18}/><span><b>Privacidade em primeiro lugar</b><small>Ambiente em preparação</small></span></div><button className="nav-item"><Settings size={18}/>Configurações</button><div className="profile"><div className="profile-avatar">N</div><span><b>Nutricionista</b><small>Conta individual</small></span><ChevronDown size={15}/></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb">NutriQuali <span>/</span> {active}</div><div className="top-actions"><button className="icon-button" aria-label="Notificações"><Bell size={19}/></button><div className="top-avatar">N</div></div></header>
      <section className="content">
        <div className="page-heading"><div><p className="eyebrow">SEU ESPAÇO DE CUIDADO</p><h1>{pageTitle}</h1><p className="muted">{active === 'Visão geral' ? 'Organize seus atendimentos e acompanhe a evolução dos seus pacientes.' : 'Ferramentas para organizar seu atendimento nutricional.'}</p></div><button className="primary" onClick={() => {setShowCalc(true); setNotice('')}}><Plus size={18}/> Novo cálculo</button></div>
        {notice && <div className="notice">{notice}</div>}
        <div className="notice warning"><ShieldCheck size={18}/><span><b>Versão inicial em desenvolvimento.</b> Não cadastre dados reais de pacientes ainda. O armazenamento seguro, autenticação e permissões precisam ser configurados antes do uso clínico.</span></div>
        {active === 'Visão geral' ? <>
          <div className="metrics"><Metric title="Pacientes ativos" value="—" note="Aguardando configuração segura" icon={Users}/><Metric title="Consultas no mês" value="—" note="Seus próximos atendimentos" icon={CalendarDays}/><Metric title="Planos alimentares" value="—" note="Planos em acompanhamento" icon={Apple}/><Metric title="Evoluções registradas" value="—" note="Histórico de acompanhamento" icon={Activity}/></div>
          <div className="grid-two"><section className="panel"><div className="panel-heading"><div><h2>Atividade recente</h2><p>Seu consultório em um só lugar</p></div><button className="text-button" onClick={() => setActive('Consultas e prontuários')}>Ver consultas</button></div><div className="empty"><div className="empty-icon"><CalendarDays size={23}/></div><b>Nenhuma atividade por enquanto</b><p>Quando o sistema estiver configurado, seus atendimentos e atualizações aparecerão aqui.</p></div></section>
          <section className="panel"><div className="panel-heading"><div><h2>Acesso rápido</h2><p>Ferramentas do dia a dia</p></div></div><div className="quick-list"><button onClick={() => setActive('Pacientes')}><Users/><span><b>Cadastro de pacientes</b><small>Dados e prontuários</small></span><ArrowUpRight/></button><button onClick={() => setShowCalc(true)}><HeartPulse/><span><b>Calculadora nutricional</b><small>Estimativa energética e macros</small></span><ArrowUpRight/></button><button onClick={() => setActive('Planos alimentares')}><Utensils/><span><b>Planejamento alimentar</b><small>Planos e refeições</small></span><ArrowUpRight/></button></div></section></div>
        </> : <section className="panel section-panel"><div className="panel-heading"><div><h2>{active}</h2><p>Este módulo será implementado na próxima etapa.</p></div><button className="primary" onClick={() => setNotice('Este módulo ainda está em construção. Nenhum dado foi salvo.')}><Plus size={17}/> Adicionar</button></div>{active === 'Pacientes' ? <><div className="searchbox"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar pacientes (disponível após configuração)"/></div><div className="empty"><div className="empty-icon"><Users size={23}/></div><b>Seu espaço de pacientes está pronto para ser construído</b><p>Cadastro, histórico, anamnese, alergias, restrições e objetivos serão adicionados aqui.</p></div></> : <div className="empty"><div className="empty-icon"><ClipboardList size={23}/></div><b>Módulo em desenvolvimento</b><p>Vamos construir esta área com campos clínicos, histórico e relatórios próprios.</p></div>}</section>}
        <footer>NutriQuali <span>•</span> Cuidado organizado, decisões com propósito.</footer>
      </section>
    </main>
    {showCalc && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowCalc(false)}><section className="modal"><div className="modal-head"><div><p className="eyebrow">FERRAMENTA DE APOIO</p><h2>Calculadora nutricional</h2></div><button className="close" onClick={() => setShowCalc(false)}>×</button></div><p className="muted">Estimativa pela equação de Mifflin-St Jeor. Confira os dados e valide a indicação clínica.</p><div className="form-grid"><label>Sexo usado na equação<select value={sex} onChange={e => setSex(e.target.value)}><option value="female">Feminino</option><option value="male">Masculino</option></select></label><label>Idade (anos)<input type="number" min="18" value={age} onChange={e => setAge(e.target.value)}/></label><label>Peso (kg)<input type="number" min="1" step=".1" value={weight} onChange={e => setWeight(e.target.value)}/></label><label>Altura (cm)<input type="number" min="1" value={height} onChange={e => setHeight(e.target.value)}/></label><label className="full">Fator de atividade<select value={factor} onChange={e => setFactor(e.target.value)}><option value="1.2">1,20 — Sedentário</option><option value="1.375">1,375 — Leve</option><option value="1.55">1,55 — Moderado</option><option value="1.725">1,725 — Alto</option><option value="1.9">1,90 — Muito alto</option></select></label></div><div className="results"><div><small>GEB estimado</small><b>{energy.geb} <small>kcal/dia</small></b></div><div><small>GET estimado</small><b>{energy.get} <small>kcal/dia</small></b></div><div><small>IMC calculado</small><b>{calculateBmi(Number(weight), Number(height))} <small>kg/m²</small></b></div></div><div className="macro-row"><span>Proteínas <b>{energy.macros.proteinG} g</b></span><span>Carboidratos <b>{energy.macros.carbsG} g</b></span><span>Gorduras <b>{energy.macros.fatG} g</b></span></div><p className="fine-print">Distribuição ilustrativa de 20% proteínas, 50% carboidratos e 30% gorduras. Não é prescrição. Ajuste percentuais e estratégia conforme avaliação individual.</p><button className="primary full-button" onClick={() => setShowCalc(false)}>Concluir</button></section></div>}
  </div>;
}