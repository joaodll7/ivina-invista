// ============================================================
// REGISTRO DE VISITAS
// ============================================================
// Quando o cliente quer visitar um imóvel, a Ívina anota aqui
// (visitas.txt) pro corretor confirmar o horário depois.
// ============================================================

import fs from 'fs';
import path from 'path';

const ARQUIVO = path.join(__dirname, '..', 'visitas.txt');

export function salvarVisita(telefone: string, detalhe: string): void {
  const agora = new Date().toLocaleString('pt-BR');
  const numero = telefone.replace('whatsapp:', '');
  const bloco =
    `\n===== VISITA — ${agora} =====\n` +
    `WhatsApp: ${numero}\n` +
    `${detalhe}\n`;
  try {
    fs.appendFileSync(ARQUIVO, bloco, 'utf8');
    console.log(`📅 Visita registrada (${numero})`);
  } catch (e) {
    console.error('❌ Erro ao salvar a visita:', e);
  }
}
