import { expect, test } from 'vitest';
import { inviteLink, safeLink, whatsNumber } from '../src/lib/online';

test('link da videochamada', () => {
  expect(safeLink('meet.google.com/abc-defg-hij')).toBe('https://meet.google.com/abc-defg-hij'); expect(safeLink('')).toBe('');
  for (const bad of ['javascript:alert(1)', 'http://x.com', 'sala da aline', 'link']) expect(safeLink(bad)).toBeNull();
});
test('telefone e mensagem do WhatsApp', () => {
  expect(whatsNumber('(51) 99999-0000')).toBe('5551999990000'); expect(whatsNumber('+55 51 99999-0000')).toBe('5551999990000'); expect(whatsNumber('9999-0000')).toBeNull();
  const u = new URL(inviteLink({ occurred_at: new Date(2026, 11, 23, 10, 0).toISOString(), meeting_url: 'meet.google.com/abc' }, { full_name: 'Ana Teste', phone: '51999990000' }, { full_name: 'Aline Oliveira' }));
  expect(u.searchParams.get('text')).toBe('Olá, Ana! Sua consulta on-line com Aline Oliveira está marcada para 23/12/2026, às 10h00.\n\nLink da videochamada: https://meet.google.com/abc');
});
