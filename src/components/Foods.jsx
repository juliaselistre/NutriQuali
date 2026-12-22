// Ilustrações próprias do NutriQuali: traço solto e mancha de cor deslocada.
import { useId } from 'react';

const turn = (n, el, step = 360 / n) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${i * step} 32 32)`}>{el}</g>);
const LEAF = 'M0 0C3-7 11-10 19-8 16 0 8 5 0 0ZM3-1C8-3 11-5 14-6';
const ART = {
  abacate: ['oliva', 'M32 6c8 0 10 8 13 17 4 9 9 13 9 21 0 9-10 15-22 15S11 53 11 43c0-8 5-12 8-21C22 13 24 6 32 6Z', <><path d="M32 6c8 0 10 8 13 17 4 9 9 13 9 21 0 9-10 15-22 15S11 53 11 43c0-8 5-12 8-21C22 13 24 6 32 6Z" /><path d="M32 33c6 0 9 4 9 9s-4 8-9 8-9-3-9-8 3-9 9-9ZM28 40c1-2 2-3 4-3" /></>],
  cenoura: ['rosa', 'M25 22c7-5 17 3 14 11C34 44 22 53 8 58c3-14 8-28 17-36Z', <><path d="M25 22c7-5 17 3 14 11C34 44 22 53 8 58c3-14 8-28 17-36ZM21 30l6 4M34 38l-5-3M17 40l6 3M25 46l-4-2" /><path d="M34 22c-3-6-2-11 1-16 3 4 4 9 2 15M37 23c3-7 8-11 14-12 0 6-4 11-11 13M39 26c5-3 11-3 16 0-4 4-10 5-16 2" /></>],
  limao: ['mostarda', 'M32 8a24 24 0 1 1 0 48 24 24 0 0 1 0-48Z', <><path d="M32 7c14 0 25 11 25 25S46 57 32 57 7 46 7 32 18 7 32 7Z" /><path d="M32 12c11 0 20 9 20 20s-9 20-20 20-20-9-20-20 9-20 20-20Z" />{turn(8, <path d="M32 28.500 27.500 18.500c1-3 8-3 9 0Z" />)}</>],
  morango: ['rosa', 'M32 58C18 50 9 38 12 27c2-8 10-9 20-6 10-3 18-2 20 6 3 11-6 23-20 31Z', <><path d="M32 58C18 50 9 38 12 27c2-8 10-9 20-6 10-3 18-2 20 6 3 11-6 23-20 31Z" /><path d="M32 22c-6 1-11-1-14-6 4-1 8 0 11 2-1-5 0-8 3-12 3 4 4 7 3 12 3-2 7-3 11-2-3 5-8 7-14 6Z" /><path d="M21 32v3M31 30v3M42 32v3M26 40v3M37 40v3M32 48v3M19 41l1 2M45 40l-1 3" /></>],
  banana: ['mostarda', 'M13 9c2-2 5-1 6 2 2 17 12 28 32 34 3 1 4 5 1 7-20 7-43-10-40-36 0-3 0-5 1-7Z', <><path d="M13 9c2-2 5-1 6 2 2 17 12 28 32 34 3 1 4 5 1 7-20 7-43-10-40-36 0-3 0-5 1-7Z" /><path d="M16 21c4 15 14 24 31 28M12 14l6-1" /></>],
  brocolis: ['oliva', 'M16 36c-8-1-9-10-3-13-1-8 8-12 13-8 4-7 15-6 17 1 8-1 12 7 8 12 4 5-1 10-7 9-4 4-9 3-12 0-4 4-12 4-16-1Z', <><path d="M16 36c-8-1-9-10-3-13-1-8 8-12 13-8 4-7 15-6 17 1 8-1 12 7 8 12 4 5-1 10-7 9-4 4-9 3-12 0-4 4-12 4-16-1Z" /><path d="M23 39c3 6 3 13 0 19h17c-3-6-2-13 2-20M31 39v7M20 27c1-3 4-4 6-2M35 23c2-3 6-2 7 1M29 31c2-2 5-1 6 1" /></>],
  cereja: ['rosa', 'M19 37a10 10 0 1 1 0 20 10 10 0 0 1 0-20ZM45 38a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z', <><path d="M20 36c6 0 10 4 10 10s-4 10-10 10-10-4-10-10 4-10 10-10ZM45 38c6 0 9 4 9 10s-4 9-9 9-10-3-10-9 4-10 10-10Z" /><path d="M20 37C22 24 30 14 42 8c3 9 4 19 3 31M42 8c-8-4-17-2-22 4 8 4 16 3 22-4ZM15 45c0-2 1-4 3-5M40 47c0-2 1-4 3-5" /></>],
  ervilha: ['sage', 'M6 13c22-1 45 16 50 41C32 57 10 38 6 13Z', <><path d="M6 13c22-1 45 16 50 41C32 57 10 38 6 13ZM6 13 3 7" /><path d="M21 23c3 0 5 2 5 5s-2 4-5 4-4-2-4-4 2-5 4-5ZM32 31c3 0 5 2 5 5s-2 5-5 5-5-2-5-5 2-5 5-5ZM43 40c3 0 4 2 4 4s-2 4-4 4-4-2-4-4 1-4 4-4Z" /></>],
  maca: ['rosa', 'M32 20c-6-5-21-3-21 13 0 14 10 25 16 25 3 0 3-2 5-2s2 2 5 2c6 0 16-11 16-25 0-16-15-18-21-13Z', <><path d="M32 20c-6-5-21-3-21 13 0 14 10 25 16 25 3 0 3-2 5-2s2 2 5 2c6 0 16-11 16-25 0-16-15-18-21-13Z" /><path d="M32 20c0-5-1-9-4-13M32 14c3-6 9-8 15-7-1 6-7 10-15 7M17 33c0-4 2-7 5-8" /></>],
  ramo: ['sage', 'M35 10c8-4 14-3 19 2-6 6-13 6-19-2ZM29 30c8-5 16-4 21 1-6 6-14 6-21-1ZM29 22C20 18 14 19 9 25c7 5 14 4 20-3ZM28 42c-9-4-15-3-20 3 7 5 14 4 20-3Z', <><path d="M30 60c-3-18 0-36 9-54" />{[[33, 18, 0], [30, 32, 4], [29, 46, 6]].map(([x, y, r]) => <path key={y} d={LEAF} transform={`translate(${x} ${y}) rotate(${r})`} />)}{[[32, 24], [29.500, 38], [29, 52]].map(([x, y]) => <path key={y} d={LEAF} transform={`translate(${x} ${y}) scale(-1 1)`} />)}</>],
};
export const FOOD_NAMES = Object.keys(ART);
const Art = ({ name }) => { const [tone, blob, lines] = ART[name]; return <><path d={blob} className={`blob ${tone}`} transform="translate(4 3)" /><g className="ink">{lines}</g></>; };

export const Food = ({ name, size = 72 }) => <svg className="food" viewBox="-3 0 70 64" width={size} height={size * 64 / 70} aria-hidden="true"><Art name={name} /></svg>;

const TILE = [['abacate', 8, 6, -14], ['limao', 92, 0, 0, .8], ['ramo', 160, 8, 18], ['cenoura', 236, 10, 0], ['morango', 48, 78, 12, .9], ['banana', 122, 74, -8], ['brocolis', 200, 86, 8], ['cereja', 268, 92, -6, .8], ['ervilha', 2, 148, 0], ['maca', 80, 152, 8, .9], ['ramo', 146, 158, -28, .9], ['abacate', 222, 166, 22, .9]];
const DOTS = [[82, 66], [90, 73], [196, 74], [268, 78], [30, 132], [38, 140], [116, 142], [190, 158], [282, 160], [290, 168], [66, 226], [210, 236], [142, 232]];
export function Pattern({ className = '', scale = 1 }) {
  const id = useId();
  return <svg className={`pattern ${className}`} aria-hidden="true"><defs><pattern id={id} width="312" height="244" patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
    {TILE.map(([n, x, y, r, s = 1], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r} 32 32) scale(${s})`}><Art name={n} /></g>)}
    {DOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" className="ink" />)}
  </pattern></defs><rect width="100%" height="100%" fill={`url(#${id})`} /></svg>;
}
