import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ageFrom, fmtDate, isoDate, num, SEX, byDate, fold } from './format';
import { calculateBmi, classifyBmi, mealTotals, planTotals, macroShare, SKINFOLDS, waistHipRatio } from './nutrition';
import { TACO_SOURCE } from './taco';
import { evaluate, STATUS } from './exams';
import { isDemo } from './db';

const DARK = [74, 86, 55], INK = [47, 52, 38], MUTED = [102, 106, 89], SOFT = [247, 240, 236], ROSE = [246, 176, 187];
const M = 16, W = 210, BOTTOM = 278;

function start(title, patient, profile) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.setProperties({ title });
  doc.setDrawColor(...ROSE).setLineWidth(.6).line(M, 30, W - M, 30);
  doc.setTextColor(...DARK).setFont('helvetica', 'bold').setFontSize(18).text(title, M, 16);
  const who = [profile.full_name, profile.crn && `CRN ${profile.crn}`].filter(Boolean).join('  |  ');
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...MUTED).text(who || 'NutriQuali', M, 24);
  let y = 40;
  if (patient) {
    doc.setTextColor(...INK).setFont('helvetica', 'bold').setFontSize(13).text(doc.splitTextToSize(patient.full_name, 120)[0], M, y);
    const age = ageFrom(patient.birth_date);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...MUTED)
      .text([age != null && `${age} anos`, SEX[patient.sex]].filter(Boolean).join('  |  '), M, y + 5.5)
      .text(`Emitido em ${fmtDate(isoDate())}`, W - M, y, { align: 'right' });
    y += 14;
  }
  return { doc, y };
}
const room = (s, h) => { if (s.y + h > BOTTOM) { s.doc.addPage(); s.y = 18; } };
function heading(s, text) {
  room(s, 16);
  s.doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...DARK).text(text, M, s.y + 4); s.y += 8;
}
function para(s, text) {
  s.doc.setFont('helvetica', 'normal').setFontSize(10.5);
  for (const line of s.doc.splitTextToSize(String(text), W - 2 * M)) {
    room(s, 6); s.doc.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(...INK).text(line, M, s.y + 4); s.y += 5.4;
  }
  s.y += 3;
}
function table(s, head, body, opt = {}) {
  autoTable(s.doc, {
    startY: s.y, head: head && [head], body, margin: { left: M, right: M, top: 18, bottom: 22 }, theme: 'plain',
    styles: { font: 'helvetica', fontSize: 9.5, textColor: INK, cellPadding: { top: 1.9, bottom: 1.9, left: 2.5, right: 2.5 }, lineColor: [234, 223, 217], lineWidth: { bottom: .2 } },
    headStyles: { fillColor: SOFT, textColor: DARK, fontStyle: 'bold' }, rowPageBreak: 'avoid', ...opt,
  });
  s.y = s.doc.lastAutoTable.finalY + 7;
}
function finish(s, profile, note) {
  const { doc } = s, n = doc.getNumberOfPages();
  const contact = [profile.phone, profile.email].filter(Boolean).join('  |  ');
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setDrawColor(234, 223, 217).setLineWidth(.2).line(M, 283, W - M, 283);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...MUTED);
    doc.text(doc.splitTextToSize([isDemo && 'VERSÃO DE TESTE', contact, note].filter(Boolean).join('\n'), 155).slice(0, 3), M, 287);
    doc.text(`${i} de ${n}`, W - M, 287, { align: 'right' });
  }
  return doc;
}
function lineChart(s, title, points, unit) {
  const h = 46, { doc } = s; room(s, h + 14);
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(...INK).text(title, M, s.y + 3); s.y += 7;
  const x0 = M + 12, x1 = W - M - 14, ys = points.map(p => p.y), p0 = Math.max((Math.max(...ys) - Math.min(...ys)) * .2, .5);
  const lo = Math.min(...ys) - p0, hi = Math.max(...ys) + p0, ts = points.map(p => +new Date(p.x)), X = t => x0 + (t - ts[0]) / (ts.at(-1) - ts[0] || 1) * (x1 - x0), Y = v => s.y + 4 + (hi - v) / (hi - lo) * (h - 12);
  doc.setFont('helvetica', 'normal').setFontSize(8).setDrawColor(234, 223, 217).setLineWidth(.2);
  [lo, (lo + hi) / 2, hi].forEach(v => { doc.setTextColor(...MUTED).line(x0, Y(v), x1, Y(v)); doc.text(num(v), x0 - 2, Y(v) + 1, { align: 'right' }); });
  doc.setDrawColor(...DARK).setLineWidth(.7); points.slice(1).forEach((p, i) => doc.line(X(ts[i]), Y(points[i].y), X(ts[i + 1]), Y(p.y)));
  points.forEach((p, i) => { doc.setFillColor(...DARK).circle(X(ts[i]), Y(p.y), 1.1, 'F'); });
  [0, points.length - 1].forEach((i, k) => {
    doc.setTextColor(...INK).text(`${num(points[i].y)} ${unit}`, X(ts[i]), Y(points[i].y) - 2.6, { align: k ? 'right' : 'left' });
    doc.setTextColor(...MUTED).text(fmtDate(points[i].x), X(ts[i]), s.y + h - 3, { align: k ? 'right' : 'left' });
  });
  s.y += h + 5;
}

export function mealPlanPdf({ plan, patient, profile, showNutrition }) {
  const s = start('Plano alimentar', patient, profile), t = planTotals(plan.meals), sh = macroShare(t);
  s.doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...DARK).text(s.doc.splitTextToSize(plan.title, W - 2 * M), M, s.y); s.y += 8;
  if (plan.start_date) para(s, `Período: ${fmtDate(plan.start_date)}${plan.end_date ? ` a ${fmtDate(plan.end_date)}` : ' em diante'}`);
  if (showNutrition) table(s, ['Energia', 'Proteínas', 'Carboidratos', 'Gorduras', 'Fibras'], [[`${num(t.kcal, 0)} kcal`, `${num(t.p, 0)} g (${num(sh.p, 0)}%)`, `${num(t.c, 0)} g (${num(sh.c, 0)}%)`, `${num(t.f, 0)} g (${num(sh.f, 0)}%)`, `${num(t.fiber, 0)} g`]]);
  plan.meals.forEach(m => {
    room(s, 26); heading(s, `${m.time ? `${m.time.replace(':', 'h')}   ` : ''}${m.name}${showNutrition ? `   (${num(mealTotals(m).kcal, 0)} kcal)` : ''}`);
    if (m.items.length) table(s, null, m.items.map(i => [i.name, i.measure || '', `${num(i.grams)} g`]), { columnStyles: { 1: { cellWidth: 50 }, 2: { cellWidth: 24, halign: 'right' } } });
    if (m.notes) { s.y -= 3; para(s, m.notes); }
  });
  if (plan.guidance) { heading(s, 'Orientações'); para(s, plan.guidance); }
  if (patient.allergies) { heading(s, 'Alergias registradas'); para(s, patient.allergies); }
  return finish(s, profile, showNutrition ? `Composição: ${TACO_SOURCE}` : '');
}

const LABELS = { arm: 'Braço', forearm: 'Antebraço', chest: 'Tórax', abdomen: 'Abdome', thigh: 'Coxa', calf: 'Panturrilha', neck: 'Pescoço' };
function assessmentRows(a, patient) {
  const age = ageFrom(patient.birth_date, new Date(`${a.measured_at}T12:00:00`)), bmi = calculateBmi(a.weight_kg, a.height_cm), cls = classifyBmi(bmi, age), rcq = waistHipRatio(a.waist_cm, a.hip_cm);
  return [
    a.measured_by && ['Origem das medidas', a.measured_by === 'patient' ? 'Informadas pelo paciente' : 'Feitas por um profissional'],
    a.weight_kg && ['Peso', `${num(a.weight_kg)} kg`], a.height_cm && ['Altura', `${num(a.height_cm)} cm`],
    bmi && ['IMC', `${num(bmi)} kg/m²${age != null && cls ? `  (${cls.label})` : ''}`],
    a.waist_cm && ['Cintura', `${num(a.waist_cm)} cm`], a.hip_cm && ['Quadril', `${num(a.hip_cm)} cm`], rcq && ['Relação cintura/quadril', num(rcq, 2)],
    ...Object.entries(a.circumferences || {}).filter(([, v]) => v).map(([k, v]) => [LABELS[k] || k, `${num(v)} cm`]),
    ...Object.entries(a.skinfolds || {}).filter(([, v]) => v).map(([k, v]) => [`Dobra ${(SKINFOLDS[k] || k).toLowerCase()}`, `${num(v)} mm`]),
    a.body_fat_pct && ['Gordura corporal', `${num(a.body_fat_pct)}%${a.body_fat_method ? `  (${a.body_fat_method})` : ''}`],
    a.muscle_mass_kg && ['Massa muscular', `${num(a.muscle_mass_kg)} kg`],
  ].filter(Boolean);
}
export function assessmentPdf({ assessment, patient, profile }) {
  const s = start('Avaliação antropométrica', patient, profile);
  heading(s, `Avaliação de ${fmtDate(assessment.measured_at)}`); table(s, ['Medida', 'Resultado'], assessmentRows(assessment, patient));
  if (assessment.notes) { heading(s, 'Observações'); para(s, assessment.notes); }
  return finish(s, profile);
}

function evolution(s, list) {
  const series = [['Peso', 'weight_kg', 'kg'], ['Cintura', 'waist_cm', 'cm'], ['Gordura corporal', 'body_fat_pct', '%'], ['Massa muscular', 'muscle_mass_kg', 'kg']];
  series.forEach(([t, k, u]) => { const pts = list.filter(a => a[k]).map(a => ({ x: a.measured_at, y: Number(a[k]) })); if (pts.length > 1) lineChart(s, t, pts, u); });
  heading(s, 'Histórico de medidas');
  table(s, ['Data', 'Peso', 'IMC', 'Cintura', 'Quadril', '% gordura', 'Massa musc.'], list.map(a => [fmtDate(a.measured_at), num(a.weight_kg), num(calculateBmi(a.weight_kg, a.height_cm)), num(a.waist_cm), num(a.hip_cm), num(a.body_fat_pct), num(a.muscle_mass_kg)]));
}
export function evolutionPdf({ assessments, patient, profile }) {
  const s = start('Relatório de evolução', patient, profile); evolution(s, [...assessments].sort(byDate('measured_at')));
  return finish(s, profile);
}

export function reportPdf({ patient, profile, consultations, assessments, exams, calcs }) {
  const s = start('Relatório nutricional', patient, profile);
  const facts = [['Objetivo', patient.goals], ['Alergias', patient.allergies], ['Restrições', patient.restrictions]].filter(r => r[1]);
  if (facts.length) { heading(s, 'Informações gerais'); table(s, null, facts, { columnStyles: { 0: { cellWidth: 40, fontStyle: 'bold' } } }); }
  const as = [...assessments].sort(byDate('measured_at')), last = as.at(-1);
  if (last) { heading(s, `Última avaliação (${fmtDate(last.measured_at)})`); table(s, null, assessmentRows(last, patient), { columnStyles: { 0: { cellWidth: 60, fontStyle: 'bold' } } }); }
  const c = [...calcs].sort(byDate('created_at')).at(-1);
  if (c) { heading(s, `Necessidades energéticas (${fmtDate(c.calculated_at)})`); table(s, ['TMB / GEB', 'GET', 'VET', 'Proteínas', 'Carboidratos', 'Gorduras'], [[`${num(c.results.geb, 0)} kcal`, `${num(c.results.get, 0)} kcal`, `${num(c.results.vet, 0)} kcal`, `${c.results.macros.p} g`, `${c.results.macros.c} g`, `${c.results.macros.f} g`]]); }
  if (as.length > 1) evolution(s, as);
  const ex = exams.flatMap(e => (e.results?.items || []).map(i => [fmtDate(e.exam_date), i.name, `${num(i.value, 2)} ${i.unit || ''}`, i.ref || '', STATUS[evaluate(i, patient, e.exam_date).status]]));
  if (ex.length) { heading(s, 'Exames registrados'); table(s, ['Data', 'Exame', 'Resultado', 'Referência', 'Situação'], ex); para(s, 'Situação: comparação com a referência do laboratório ou, na falta dela, com a referência geral para adultos. Não é diagnóstico.'); }
  const cs = consultations.filter(x => x.status === 'done');
  if (cs.length) para(s, `Consultas realizadas: ${cs.length}. Última em ${fmtDate([...cs].sort(byDate('occurred_at')).at(-1).occurred_at)}.`);
  return finish(s, profile);
}
export function guidancePdf({ title, text, patient, profile }) {
  const s = start(title || 'Orientações', patient, profile); s.y += 2; text.split('\n').forEach(l => l.trim() ? para(s, l) : (s.y += 2));
  return finish(s, profile);
}

export const fileName = (kind, patient) => `${kind} ${fold(patient.full_name)}`.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + `-${isoDate()}.pdf`;
export async function deliver(doc, name) {
  const blob = doc.output('blob');
  if (isDemo && window.claude?.use) {
    const dl = await window.claude.use('downloads');
    if (!dl) throw new Error('downloads indisponível');
    await dl.save({ filename: name, data: blob }); return;
  }
  const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
