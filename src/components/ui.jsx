import { cloneElement, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { fmtDate, fmtShort, num, initials } from '../lib/format';
import { Food, FOOD_NAMES } from './Foods';
import { isPhoto } from '../lib/photo';
import { macroShare } from '../lib/nutrition';

export function Field({ label, hint, full, children }) {
  const id = useId();
  return <div className={`field${full ? ' full' : ''}`}>
    <label htmlFor={id}>{label}</label>
    {cloneElement(children, { id })}
    {hint && <small>{hint}</small>}
  </div>;
}

export const NumInput = ({ unit, ...p }) => unit
  ? <span className="with-unit"><input inputMode="decimal" autoComplete="off" {...p} /><i>{unit}</i></span>
  : <input inputMode="decimal" autoComplete="off" {...p} />;

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    ref.current.focus({ preventScroll: true });
    const key = e => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
      if (e.key !== 'Tab') return;
      const all = [...ref.current.querySelectorAll('button,input,select,textarea,a[href]')].filter(x => !x.disabled && x.offsetParent);
      if (e.shiftKey && document.activeElement === all[0]) { e.preventDefault(); all.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === all.at(-1)) { e.preventDefault(); all[0].focus(); }
    };
    const el = ref.current;
    el.addEventListener('keydown', key);
    document.body.classList.add('locked');
    return () => { el.removeEventListener('keydown', key); document.body.classList.remove('locked'); before?.focus?.(); };
  }, []);
  return <div className="backdrop"><div ref={ref} tabIndex={-1} className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
    <header><h2>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={20} /></button></header>
    {children}
  </div></div>;
}

export function FormModal({ title, onClose, onSubmit, submit = 'Salvar', wide, children, extra }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function go(e) {
    e.preventDefault(); if (busy) return;
    setBusy(true); setError('');
    try { const msg = await onSubmit(); if (msg) setError(msg); else return onClose(); }
    catch (err) { console.error(err); setError('Não foi possível salvar. Confira a internet e tente de novo; o que você digitou continua aqui.'); }
    setBusy(false);
  }
  return <Modal title={title} onClose={onClose} wide={wide}><form onSubmit={go} noValidate>
    <div className="modal-body">{children}</div>
    {error && <p className="alert" role="alert">{error}</p>}
    <footer>{extra}<span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" disabled={busy}>{busy ? 'Salvando…' : submit}</button></footer>
  </form></Modal>;
}

export function Confirm({ title, text, action, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function go() {
    setBusy(true);
    try { await onConfirm(); onClose(); } catch (e) { console.error(e); setError('Não foi possível concluir. Tente de novo.'); setBusy(false); }
  }
  return <Modal title={title} onClose={onClose}><div className="modal-body"><p>{text}</p></div>{error && <p className="alert" role="alert">{error}</p>}
    <footer><span className="grow" /><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn danger" disabled={busy} onClick={go}>{action}</button></footer></Modal>;
}

export const Empty = ({ title, text, children }) => <div className="empty"><Food name={FOOD_NAMES[title.length % FOOD_NAMES.length]} size={64} /><b>{title}</b>{text && <p>{text}</p>}{children}</div>;
export const Avatar = ({ name, photo }) => isPhoto(photo) ? <img className="avatar" src={photo} alt="" /> : <span className="avatar" aria-hidden="true">{initials(name)}</span>;
export const Tag = ({ tone = 'neutral', children }) => <span className={`tag ${tone}`}>{children}</span>;

export const MACROS = [['p', 'Proteínas'], ['c', 'Carboidratos'], ['f', 'Gorduras']];

// O "prato": distribuição de macros em volta, energia no centro.
export function Plate({ totals, target, size = 190 }) {
  const share = macroShare(totals), r = 80, len = 2 * Math.PI * r;
  let off = 0;
  const has = share.p + share.c + share.f > 0;
  return <svg className="plate" viewBox="0 0 200 200" width={size} height={size} role="img"
    aria-label={`${num(totals.kcal, 0)} kcal: proteínas ${num(share.p, 0)}%, carboidratos ${num(share.c, 0)}%, gorduras ${num(share.f, 0)}%`}>
    <circle cx="100" cy="100" r="97" className="plate-rim" /><circle cx="100" cy="100" r={r} className="plate-track" />
    {has && MACROS.map(([k]) => {
      const l = share[k] / 100 * len, gap = share[k] > 2 && share[k] < 99 ? 4 : 0;
      const el = <circle key={k} cx="100" cy="100" r={r} className={`plate-arc m-${k}`} strokeDasharray={`${Math.max(0, l - gap)} ${len}`} strokeDashoffset={-off} transform="rotate(-90 100 100)" />;
      off += l; return el;
    })}
    <text x="100" y="102" className="plate-num">{num(totals.kcal, 0)}</text>
    <text x="100" y="124" className="plate-sub">{target ? `de ${num(target, 0)} kcal` : 'kcal'}</text>
  </svg>;
}

// Barra fina de macros, para resumos que acompanham a rolagem.
export function MacroBar({ totals }) {
  const share = macroShare(totals);
  return <span className="macrobar" role="img" aria-label={MACROS.map(([k, l]) => `${l} ${num(share[k], 0)}%`).join(', ')}>{MACROS.map(([k]) => share[k] > 0 && <i key={k} className={`m-${k}`} style={{ flexGrow: share[k] }} />)}</span>;
}

export function Spark({ values }) {
  const lo = Math.min(...values), hi = Math.max(...values), y = v => 22 - (v - lo) / (hi - lo || 1) * 16, x = i => 4 + i / (values.length - 1) * 56;
  return <svg className="spark" width="66" height="28" aria-hidden="true"><polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} /><circle cx={x(values.length - 1)} cy={y(values.at(-1))} r="3.5" /></svg>;
}

// Grupo recolhível de campos; mostra quantos já têm resposta.
export function Group({ title, filled, children }) {
  const [start] = useState(filled > 0);
  return <details className="group full" open={start || undefined}><summary><span>{title}</span><small>{filled ? `${filled} ${filled === 1 ? 'preenchido' : 'preenchidos'}` : 'Opcional'}</small></summary><div className="form">{children}</div></details>;
}

export function MacroList({ totals, weight }) {
  const share = macroShare(totals);
  return <ul className="macros">{MACROS.map(([k, l]) => <li key={k}><i className={`dot m-${k}`} /><span>{l}</span><b>{num(totals[k], 0)} g</b><small>{num(share[k], 0)}%{weight ? ` · ${num(totals[k] / weight, 1)} g/kg` : ''}</small></li>)}</ul>;
}

export function LineChart({ points, unit, label }) {
  const box = useRef(null), [w, setW] = useState(320), [hover, setHover] = useState(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width))); ro.observe(box.current); return () => ro.disconnect(); }, []);
  const H = 210, L = 40, R = 26, T = 24, B = 30;
  const ys = points.map(p => p.y), lo0 = Math.min(...ys), hi0 = Math.max(...ys), padY = Math.max((hi0 - lo0) * .25, Math.abs(hi0) * .01, .5);
  const lo = lo0 - padY, hi = hi0 + padY;
  const ts = points.map(p => +new Date(`${p.x}T12:00:00`)), t0 = Math.min(...ts), t1 = Math.max(...ts);
  const X = i => t1 === t0 ? L + (w - L - R) / 2 : L + (ts[i] - t0) / (t1 - t0) * (w - L - R);
  const Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const ticks = [0, 1, 2, 3].map(i => lo + (hi - lo) * i / 3);
  const near = e => {
    const x = e.clientX - box.current.getBoundingClientRect().left;
    setHover(points.reduce((b, _, i) => Math.abs(X(i) - x) < Math.abs(X(b) - x) ? i : b, 0));
  };
  const last = points.length - 1, h = hover != null && hover <= last ? hover : null;
  return <div className="chart" ref={box} onPointerMove={near} onPointerDown={near} onPointerLeave={() => setHover(null)}>
    <svg width={w} height={H} role="img" aria-label={`${label}: de ${num(ys[0])} para ${num(ys[last])} ${unit}`}>
      {ticks.map((t, i) => <g key={i}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} className="grid" /><text x={L - 8} y={Y(t) + 4} className="axis" textAnchor="end">{num(t, hi - lo < 3 ? 1 : 0)}</text></g>)}
      <text x={X(0)} y={H - 8} className="axis" textAnchor={points.length > 1 ? 'start' : 'middle'}>{fmtShort(points[0].x)}</text>
      {t1 !== t0 && <text x={X(last)} y={H - 8} className="axis" textAnchor="end">{fmtShort(points[last].x)}</text>}
      {h != null && <line x1={X(h)} x2={X(h)} y1={T} y2={H - B} className="cross" />}
      <polyline points={points.map((p, i) => `${X(i)},${Y(p.y)}`).join(' ')} className="line" />
      {points.map((p, i) => <circle key={i} cx={X(i)} cy={Y(p.y)} r={h === i ? 6 : 4.5} className="pt" />)}
      {h == null && <text x={X(last)} y={Y(ys[last]) + (last && ys[last] < ys[last - 1] ? 22 : -12)} className="end" textAnchor={points.length > 1 ? 'end' : 'middle'}>{num(ys[last])} {unit}</text>}
    </svg>
    {h != null && <div className="tip" style={{ left: Math.min(Math.max(X(h), 60), w - 60), top: Math.max(0, Y(ys[h]) - 58) }}><b>{num(ys[h])} {unit}</b><span>{fmtDate(points[h].x)}</span></div>}
  </div>;
}

export const Bars = ({ data, label }) => {
  const max = Math.max(1, ...data.map(d => d.value));
  return <div className="bars" role="img" aria-label={`${label}: ${data.map(d => `${d.label} ${d.value}`).join(', ')}`}>{data.map((d, i) => <div key={d.label + i} title={`${d.label}: ${d.value}`}><b>{d.value}</b><i style={{ height: `${d.value / max * 100}%` }} /><span>{d.label}</span></div>)}</div>;
};
