import { useState } from 'react';
import { useStore } from '../lib/store';
import { Field, FormModal, Group } from './ui';
import { safeLink } from '../lib/online';
import { isoDate, isoTime, toDate } from '../lib/format';

export const ANAMNESIS = [['complaint', 'Queixa principal'], ['history', 'Histórico de saúde e familiar'], ['medication', 'Medicamentos e suplementos'], ['habits', 'Hábitos alimentares'], ['recall', 'Recordatório de 24 horas'], ['preferences', 'Preferências e aversões'], ['water', 'Consumo de água'], ['bowel', 'Funcionamento intestinal'], ['sleep', 'Sono'], ['activity', 'Atividade física'], ['lifestyle', 'Álcool, cigarro e rotina']];
const GROUPS = [['Saúde', ['history', 'medication']], ['Alimentação', ['habits', 'recall', 'preferences', 'water', 'bowel']], ['Rotina', ['sleep', 'activity', 'lifestyle']]];
const LONG = ['history', 'habits', 'recall', 'complaint', 'preferences', 'medication'];

// mode: "schedule" agenda; "record" registra o atendimento.
export default function ConsultationForm({ consultation: c, patientId, mode, onClose }) {
  const { save, say, data, profile } = useStore(), base = c ? toDate(c.occurred_at) : new Date(), rec = mode === 'record';
  const [f, setF] = useState({ patient_id: c?.patient_id || patientId || '', date: isoDate(base), time: isoTime(base), kind: c?.kind || '', meeting_url: c ? c.meeting_url || '' : profile.meeting_url || '', clinical_notes: c?.clinical_notes || '', anamnesis: c?.anamnesis || {} });
  const set = k => ({ value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  const label = Object.fromEntries(ANAMNESIS), box = k => <Field key={k} label={label[k]} full={LONG.includes(k)}><textarea rows={LONG.includes(k) ? 2 : 1} value={f.anamnesis[k] || ''} onChange={e => setF({ ...f, anamnesis: { ...f.anamnesis, [k]: e.target.value } })} /></Field>;
  async function submit() {
    if (!f.patient_id) return 'Escolha o paciente.';
    if (!f.date || !f.time) return 'Informe a data e o horário.';
    const link = safeLink(f.meeting_url);
    if (!rec && link === null) return 'O link da videochamada não parece válido. Copie o endereço completo da sala.';
    const when = new Date(`${f.date}T${f.time}:00`);
    if (rec && when > new Date()) return 'O atendimento registrado não pode estar no futuro. Ajuste a data ou use Agendar.';
    if (!rec && !c && when < new Date()) return 'Esse horário já passou. Para registrar um atendimento feito, use Registrar consulta.';
    await save('consultations', { patient_id: f.patient_id, occurred_at: when.toISOString(), kind: f.kind || null, clinical_notes: f.clinical_notes, anamnesis: Object.fromEntries(Object.entries(f.anamnesis).filter(([, v]) => v?.trim?.() !== '')), status: rec ? 'done' : 'scheduled', ...(rec ? {} : { meeting_url: link || null }) }, c?.id);
    say(rec ? 'Consulta registrada' : 'Consulta agendada');
  }
  return <FormModal title={rec ? 'Registrar consulta' : c ? 'Alterar agendamento' : 'Agendar consulta'} onClose={onClose} onSubmit={submit} wide={rec} submit={rec ? 'Salvar consulta' : 'Salvar'}><div className="form">
    {!patientId && !c && <Field label="Paciente" full hint={data.patients.some(p => p.active) ? null : 'Cadastre um paciente antes de agendar.'}><select {...set('patient_id')}><option value="">Escolha</option>{data.patients.filter(p => p.active).sort((a, b) => a.full_name.localeCompare(b.full_name)).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>}
    <Field label="Data"><input type="date" {...set('date')} /></Field><Field label="Horário"><input type="time" {...set('time')} /></Field>
    <Field label="Tipo" full><select {...set('kind')}><option value="">Consulta</option>{['Primeira consulta', 'Retorno', 'Reavaliação', 'Alta'].map(k => <option key={k}>{k}</option>)}</select></Field>
    {!rec && <Field label="Link da videochamada" full hint={profile.meeting_url ? null : 'Usa sempre a mesma sala? Salve o link em Ajustes e ele já vem preenchido.'}><input type="url" inputMode="url" autoComplete="off" placeholder="Google Meet, Zoom…" {...set('meeting_url')} /></Field>}
    {rec && <>{box('complaint')}{GROUPS.map(([t, ks]) => <Group key={t} title={t} filled={ks.filter(k => f.anamnesis[k]?.trim()).length}>{ks.map(box)}</Group>)}</>}
    <Field label={rec ? 'Conduta e observações profissionais' : 'Observações'} full><textarea rows={rec ? 4 : 2} {...set('clinical_notes')} /></Field>
  </div></FormModal>;
}
