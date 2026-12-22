import { useState } from 'react';
import { useStore } from '../lib/store';
import { Field, FormModal } from './ui';
import { safeLink } from '../lib/online';
import { isoDate, isoTime, toDate } from '../lib/format';

// Agendamento. O registro do atendimento fica em pages/Attend.jsx.
export default function ConsultationForm({ consultation: c, patientId, onClose }) {
  const { save, say, data, profile } = useStore(), base = c ? toDate(c.occurred_at) : new Date();
  const [f, setF] = useState({ patient_id: c?.patient_id || patientId || '', date: isoDate(base), time: isoTime(base), kind: c?.kind || '', meeting_url: c ? c.meeting_url || '' : profile.meeting_url || '', clinical_notes: c?.clinical_notes || '' });
  const set = k => ({ value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  async function submit() {
    if (!f.patient_id) return 'Escolha o paciente.';
    if (!f.date || !f.time) return 'Informe a data e o horário.';
    const link = safeLink(f.meeting_url), when = new Date(`${f.date}T${f.time}:00`);
    if (link === null) return 'O link da videochamada não parece válido. Copie o endereço completo da sala.';
    if (when < new Date() && (!c || +when !== +toDate(c.occurred_at))) return 'Esse horário já passou. Para registrar um atendimento feito, use Nova consulta na ficha do paciente.';
    await save('consultations', { patient_id: f.patient_id, occurred_at: when.toISOString(), kind: f.kind || null, clinical_notes: f.clinical_notes, status: 'scheduled', meeting_url: link || null, ...(c ? {} : { anamnesis: {} }) }, c?.id);
    say('Consulta agendada');
  }
  return <FormModal title={c ? 'Alterar agendamento' : 'Agendar consulta'} onClose={onClose} onSubmit={submit}><div className="form">
    {!patientId && !c && <Field label="Paciente" full hint={data.patients.some(p => p.active) ? null : 'Cadastre um paciente antes de agendar.'}><select {...set('patient_id')}><option value="">Escolha</option>{data.patients.filter(p => p.active).sort((a, b) => a.full_name.localeCompare(b.full_name)).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>}
    <Field label="Data"><input type="date" {...set('date')} /></Field><Field label="Horário"><input type="time" {...set('time')} /></Field>
    <Field label="Tipo" full><select {...set('kind')}><option value="">Definir na hora</option>{['Primeira consulta', 'Retorno', 'Reavaliação', 'Alta'].map(k => <option key={k}>{k}</option>)}</select></Field>
    <Field label="Link da videochamada" full hint={profile.meeting_url ? null : 'Usa sempre a mesma sala? Salve o link em Ajustes e ele já vem preenchido.'}><input type="url" inputMode="url" autoComplete="off" placeholder="Google Meet, Zoom…" {...set('meeting_url')} /></Field>
    <Field label="Observações" full><textarea rows="2" {...set('clinical_notes')} /></Field>
  </div></FormModal>;
}
