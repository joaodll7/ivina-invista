// ============================================================
// CAPTURA DE LEADS
// ============================================================
// Salva cada cliente interessado num arquivo (leads.txt) com
// data, contato e o que ele procura. Assim a equipe da Invista
// vê todos os interessados — nenhum lead se perde.
// ============================================================

import fs from 'fs';
import path from 'path';

// O arquivo fica na pasta do projeto (bia-bot/leads.txt)
const ARQUIVO = path.join(__dirname, '..', 'leads.txt');

// Guarda um lead novo no final do arquivo
export function salvarLead(telefone: string, dados: string): void {
  const agora = new Date().toLocaleString('pt-BR');
  // Deixa o número do jeito que veio (ex.: whatsapp:+5585...) mais limpo
  const numero = telefone.replace('whatsapp:', '');

  const bloco =
    `\n===== LEAD — ${agora} =====\n` +
    `WhatsApp: ${numero}\n` +
    `${dados}\n`;

  try {
    fs.appendFileSync(ARQUIVO, bloco, 'utf8');
    console.log(`📝 Lead salvo em leads.txt (${numero})`);
  } catch (e) {
    console.error('❌ Erro ao salvar o lead:', e);
  }
}

// Guarda uma captação (cliente que quer VENDER/anunciar um imóvel com a gente)
const ARQUIVO_CAPTACOES = path.join(__dirname, '..', 'captacoes.txt');

export function salvarCaptacao(telefone: string, dados: string): void {
  const agora = new Date().toLocaleString('pt-BR');
  const numero = telefone.replace('whatsapp:', '');
  const bloco =
    `\n===== CAPTAÇÃO (quer vender) — ${agora} =====\n` +
    `WhatsApp: ${numero}\n` +
    `${dados}\n`;
  try {
    fs.appendFileSync(ARQUIVO_CAPTACOES, bloco, 'utf8');
    console.log(`🏷️ Captação salva em captacoes.txt (${numero})`);
  } catch (e) {
    console.error('❌ Erro ao salvar a captação:', e);
  }
}
