import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ageFrom, crnText, fmtDate, isoDate, num, SEX, byDate, fold } from './format';
import { calculateBmi, classifyBmi, mealTotals, macroShare, SKINFOLDS, waistHipRatio } from './nutrition';
import { TACO_SOURCE } from './taco';
import { swapGrams } from './swaps';
import { daysLabel, mealsOf, menusOf, planDay, weight } from './menus';
import { recipeInfo } from './library';
import { TCLE, TCLE_AGREE } from './tcle';
import { isPhoto } from './photo';
import { evaluate, STATUS } from './exams';
import { isDemo } from './db';

const DARK = [74, 86, 55], INK = [47, 52, 38], MUTED = [102, 106, 89], SOFT = [247, 240, 236], ROSE = [246, 176, 187];
const M = 16, W = 210, BOTTOM = 278;

function start(title, patient, profile) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.setProperties({ title });
  doc.setDrawColor(...ROSE).setLineWidth(.6).line(M, 30, W - M, 30);
  doc.setTextColor(...DARK).setFont('helvetica', 'bold').setFontSize(18).text(title, M, 16);
  const who = [profile.full_name, crnText(profile)].filter(Boolean).join('  |  ');
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...MUTED).text(who || 'NutriQuali', M, 24);
  if (isPhoto(profile.photo)) {
    doc.saveGraphicsState(); doc.circle(W - M - 9, 17, 9, null); doc.clip(); doc.discardPath();
    doc.addImage(profile.photo, 'JPEG', W - M - 18, 8, 18, 18); doc.restoreGraphicsState();
  }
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
// Espaço para assinatura; com assinatura eletrônica, o selo entra aqui.
function sign(s, name, detail, x = M) {
  if (x === M) { room(s, 30); s.y += 17; }
  s.doc.setDrawColor(...MUTED).setLineWidth(.25).line(x, s.y, x + 74, s.y);
  s.doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(...INK).text(s.doc.splitTextToSize(name || ' ', 74)[0], x, s.y + 4.6);
  s.doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...MUTED).text(detail || ' ', x, s.y + 8.6);
}
const signPro = (s, profile) => { if (profile.full_name) { sign(s, profile.full_name, `Nutricionista${profile.crn ? `, ${crnText(profile)}` : ''}`); s.y += 12; } };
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
  const s = start('Plano alimentar', patient, profile), t = planDay(plan), menus = menusOf(plan).filter(m => m.days.length && mealsOf(plan, m.id).length), sh = macroShare(t);
  s.doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...DARK).text(s.doc.splitTextToSize(plan.title, W - 2 * M), M, s.y); s.y += 8;
  if (plan.start_date) para(s, `Período: ${fmtDate(plan.start_date)}${plan.end_date ? ` a ${fmtDate(plan.end_date)}` : ' em diante'}`);
  if (showNutrition) table(s, [menus.length > 1 ? 'Média por dia' : 'Energia', 'Proteínas', 'Carboidratos', 'Gorduras', 'Fibras'], [[`${num(t.kcal, 0)} kcal`, `${num(t.p, 0)} g (${num(sh.p, 0)}%)`, `${num(t.c, 0)} g (${num(sh.c, 0)}%)`, `${num(t.f, 0)} g (${num(sh.f, 0)}%)`, `${num(t.fiber, 0)} g`]]);
  menus.forEach((menu, k) => { if (menus.length > 1) { room(s, 90); s.doc.setFillColor(...SOFT).roundedRect(M, s.y, W - 2 * M, 9, 2, 2, 'F'); s.doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...DARK).text(daysLabel(menu.days), M + 4, s.y + 6.1); s.y += 14; }
   mealsOf(plan, menu.id).forEach(m => {
    room(s, 26); heading(s, `${m.time ? `${m.time.replace(':', 'h')}   ` : ''}${m.name}${showNutrition ? `   (${num(mealTotals(m).kcal, 0)} kcal)` : ''}`);
    if (m.items.length) table(s, null, m.items.flatMap(i => [[i.name, i.measure || '', `${num(i.grams)} g`], ...(i.subs || []).map(x => [{ content: `ou  ${x.name}`, styles: { textColor: MUTED, cellPadding: { top: 1.2, bottom: 1.2, left: 7, right: 2.5 } } }, { content: x.measure || '', styles: { textColor: MUTED } }, { content: `${num(swapGrams(i, x))} g`, styles: { textColor: MUTED } }])]), { columnStyles: { 1: { cellWidth: 50 }, 2: { cellWidth: 24, halign: 'right' } } });
    if (m.notes) { s.y -= 3; para(s, m.notes); }
  }); });
  if (plan.meals.some(m => m.items.some(i => i.subs?.length))) para(s, 'Onde aparece "ou", escolha apenas uma das opções, na quantidade indicada.');
  if (plan.guidance) { heading(s, 'Orientações'); para(s, plan.guidance); }
  if (patient.allergies) { heading(s, 'Alergias registradas'); para(s, patient.allergies); }
  signPro(s, profile);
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
  const dx = [...cs].sort(byDate('occurred_at')).reverse().find(x => x.anamnesis?.diagnosis);
  if (dx) { heading(s, `Diagnóstico nutricional (${fmtDate(dx.occurred_at)})`); para(s, dx.anamnesis.diagnosis); }
  if (cs.length) para(s, `Consultas realizadas: ${cs.length}. Última em ${fmtDate([...cs].sort(byDate('occurred_at')).at(-1).occurred_at)}.`);
  signPro(s, profile);
  return finish(s, profile);
}
export function guidancePdf({ title, text, patient, profile }) {
  const s = start(title || 'Orientações', patient, profile); s.y += 2; text.split('\n').forEach(l => l.trim() ? para(s, l) : (s.y += 2)); signPro(s, profile);
  return finish(s, profile);
}

// Guia para o paciente se medir em casa. Pontos: cintura no meio entre a última costela e o osso
// do quadril; quadril na parte mais larga; braço no meio entre ombro e cotovelo; coxa no meio
// entre a virilha e o joelho.
const ROSA = [196, 86, 107], TRACO = [95, 109, 71];
const HALF = [[5, 32, 5, 36, 6, 39, 13, 41], [22, 43, 25, 47, 26, 55], [28, 66, 29, 74, 30, 84], [32, 96, 33, 106, 34, 116], [36, 122, 34, 129, 31, 128], [29, 124, 28, 118, 28, 115], [26, 104, 25, 95, 24, 86], [23, 78, 21, 70, 19, 62], [19, 74, 15, 82, 14.5, 92], [15, 104, 21, 110, 21.5, 122], [22, 140, 19, 158, 17, 176], [18, 190, 16, 204, 13, 222], [15, 228, 15, 232, 12, 233], [8, 234, 5, 233, 4.5, 230], [5, 214, 4, 196, 4, 180], [4, 164, 2, 150, 0, 134]];
function figure(doc, x, y, k) {
  doc.setDrawColor(...TRACO).setLineWidth(.45).setLineCap('round').setLineJoin('round');
  doc.ellipse(x, y + 17 * k, 9.5 * k, 12.5 * k, 'S');
  [1, -1].forEach(s => {
    let px = 5, py = 28;
    const segs = HALF.map(c => { const abs = c.length === 8 ? c.slice(2) : c, rel = abs.map((v, i) => i % 2 ? v - py : (v - px) * s); px = abs[4]; py = abs[5]; return rel; });
    doc.lines(segs, x + 5 * s * k, y + 28 * k, [k, k], 'S', false);
  });
}
function tape(doc, x, y, half, k) {
  doc.setDrawColor(...ROSA).setLineWidth(1.1); doc.lines([[half * .5, 3, half * 1.5, 3, half * 2, 0]], x - half * k, y, [k, k], 'S', false);
}
export function measureGuidePdf({ patient, profile }) {
  const s = start('Guia de medidas em casa', patient, profile), { doc } = s, top = s.y;
  const k = .62, cx = M + 30, fy = top + 14, Y = v => fy + v * k;
  doc.setFillColor(...SOFT).roundedRect(M, top, 60, 170, 4, 4, 'F');
  figure(doc, cx, fy, k);
  const marks = [[92, 0, 15.5, 1], [119, 0, 22, 2], [73, -25, 5, 3], [155, -11.5, 9.5, 4]];
  marks.forEach(([v, dx, half, n]) => {
    tape(doc, cx + dx * k, Y(v), half, k);
    const left = dx < 0, ex = cx + (left ? dx - half : dx + half) * k, bx = M + (left ? 5.5 : 54.5); // figura de frente: o lado direito do corpo fica à esquerda
    doc.setLineWidth(.2).setLineDashPattern([.8, .8], 0).line(ex + (left ? -1 : 1), Y(v), bx + (left ? 3.2 : -3.2), Y(v)).setLineDashPattern([], 0);
    doc.setFillColor(...ROSA).circle(bx, Y(v), 3, 'F'); doc.setTextColor(255).setFont('helvetica', 'bold').setFontSize(9).text(String(n), bx, Y(v) + 1.1, { align: 'center' });
  });
  const tx = M + 67, tw = W - M - tx; let y = top + 1;
  const block = (title, text, n) => {
    if (n) { doc.setFillColor(...ROSA).circle(tx + 3, y + 2.4, 3, 'F'); doc.setTextColor(255).setFont('helvetica', 'bold').setFontSize(9).text(String(n), tx + 3, y + 3.5, { align: 'center' }); }
    doc.setTextColor(...DARK).setFont('helvetica', 'bold').setFontSize(11.5).text(title, tx + (n ? 8.5 : 0), y + 4); y += 9;
    doc.setTextColor(...INK).setFont('helvetica', 'normal').setFontSize(10);
    doc.splitTextToSize(text, tw).forEach(l => { doc.text(l, tx, y + 1); y += 4.7; }); y += 4;
  };
  block('Antes de começar', 'Use uma fita métrica flexível, de costura. Fique em pé, com o corpo relaxado e a fita direto na pele, na horizontal, encostada sem apertar. Se puder, meça em frente ao espelho ou peça ajuda.');
  block('Peso', 'De manhã, em jejum, depois de ir ao banheiro, com roupa leve e sem sapatos. Balança em piso firme e plano, com o peso do corpo dividido nos dois pés. Use sempre a mesma balança.');
  block('Cintura', 'Ache com os dedos a última costela e o osso do quadril. Passe a fita no meio dos dois. Solte o ar normalmente, sem encolher a barriga, e leia o número.', 1);
  block('Quadril', 'Junte os pés e passe a fita na parte mais larga do bumbum.', 2);
  block('Braço direito', 'Dobre o cotovelo e marque o meio entre a ponta do ombro e a ponta do cotovelo. Depois solte o braço ao lado do corpo e passe a fita na marca.', 3);
  block('Coxa direita', 'Em pé, com o peso nas duas pernas, marque o meio entre a virilha e a parte de cima do joelho. Passe a fita na marca.', 4);
  block('Dica', 'Meça cada parte duas vezes. Se os números derem diferentes, meça de novo. Repita sempre no mesmo lugar e no mesmo horário: é isso que permite comparar.');
  s.y = Math.max(top + 176, y + 2);
  doc.setTextColor(...DARK).setFont('helvetica', 'bold').setFontSize(11.5).text('Anote e envie para sua nutricionista', M, s.y + 3); s.y += 7;
  autoTable(doc, { startY: s.y, margin: { left: M, right: M }, theme: 'grid', head: [['Data', 'Peso (kg)', 'Altura (cm)', 'Cintura', 'Quadril', 'Braço', 'Coxa']], body: [['', '', '', '', '', '', '']], styles: { font: 'helvetica', fontSize: 9, minCellHeight: 9, lineColor: [234, 223, 217], lineWidth: .2, textColor: INK }, headStyles: { fillColor: SOFT, textColor: DARK, minCellHeight: 6 } });
  s.y = doc.lastAutoTable.finalY + 5;
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...MUTED).text('Se pesar ou medir o corpo causar desconforto, não precisa fazer: converse antes com sua nutricionista.', M, s.y);
  return finish(s, profile);
}

export function tclePdf({ patient, profile }) {
  const s = start('Termo de consentimento', patient, profile), age = ageFrom(patient.birth_date);
  para(s, 'Termo de Consentimento Livre e Esclarecido para atendimento nutricional on-line.');
  TCLE.forEach(([t, x]) => { heading(s, t); para(s, x); });
  room(s, 74); heading(s, 'Concordância'); para(s, TCLE_AGREE);
  if (age != null && age < 18) para(s, 'Paciente menor de idade: a assinatura deve ser do responsável legal.');
  para(s, 'Local e data: ________________________________________________');
  sign(s, age != null && age < 18 ? 'Responsável legal' : patient.full_name, age != null && age < 18 ? `Por ${patient.full_name}` : 'Paciente');
  if (profile.full_name) sign(s, profile.full_name, `Nutricionista${profile.crn ? `, ${crnText(profile)}` : ''}`, W - M - 74);
  return finish(s, profile, 'Base: Resolução CFN nº 760/2023, Lei nº 13.709/2018 (LGPD) e Lei nº 14.510/2022.');
}
export function shoppingPdf({ list, weeks, patient, profile }) {
  const s = start('Lista de compras', patient, profile); para(s, `Quantidades para ${weeks === 1 ? '1 semana' : `${weeks} semanas`} do plano alimentar.`);
  list.forEach(g => { room(s, 24); heading(s, g.section); table(s, null, g.items.map(i => ['', i.name, weight(i.grams)]), { columnStyles: { 0: { cellWidth: 8 }, 2: { cellWidth: 28, halign: 'right' } }, didDrawCell: c => { if (c.column.index === 0) s.doc.setDrawColor(...MUTED).setLineWidth(.25).rect(c.cell.x + 2, c.cell.y + c.cell.height / 2 - 1.6, 3.2, 3.2, 'S'); } }); });
  if (list.some(g => g.items.some(i => i.ready))) para(s, 'Alimentos cozidos, grelhados ou assados estão com o peso já prontos. Carnes perdem peso no preparo; arroz e feijão ganham.');
  return finish(s, profile);
}
export function recipePdf({ recipe, profile }) {
  const s = start(s0(recipe.title), null, profile), i = recipeInfo(recipe.data); s.y = 38;
  para(s, `Rende ${recipe.data.servings} ${recipe.data.servings === 1 ? 'porção' : 'porções'} de ${num(i.portion, 0)} g.`);
  heading(s, 'Ingredientes'); table(s, null, recipe.data.items.map(x => [x.name, x.measure || '', `${num(x.grams)} g`]), { columnStyles: { 1: { cellWidth: 50 }, 2: { cellWidth: 24, halign: 'right' } } });
  if (recipe.data.steps) { heading(s, 'Modo de preparo'); recipe.data.steps.split('\n').filter(l => l.trim()).forEach(l => para(s, l)); }
  heading(s, 'Informação por porção'); table(s, ['Energia', 'Proteínas', 'Carboidratos', 'Gorduras', 'Fibras'], [[`${num(i.serving.kcal, 0)} kcal`, ...['p', 'c', 'f', 'fiber'].map(k => `${num(i.serving[k])} g`)]]);
  return finish(s, profile, `Composição: ${TACO_SOURCE}`);
}
const s0 = t => t.length > 42 ? `${t.slice(0, 40)}...` : t;

export const fileName = (kind, patient) => `${kind} ${fold(patient?.full_name || '')}`.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + `-${isoDate()}.pdf`;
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
