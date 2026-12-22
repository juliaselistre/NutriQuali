import { useState } from 'react';
import { useStore } from './store';

// Carrega o gerador de PDF só quando for usado.
export function usePdf() {
  const { profile, say } = useStore(), [busy, setBusy] = useState(false);
  async function make(kind, args, name) {
    if (busy) return; setBusy(true);
    try {
      const m = await import('./pdf');
      await m.deliver(m[kind]({ profile, ...args }), m.fileName(name, args.patient)); say('PDF gerado');
    } catch (e) { console.error(e); say('Não foi possível gerar o PDF neste aparelho'); }
    setBusy(false);
  }
  return [make, busy];
}
