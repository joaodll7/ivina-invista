// ============================================================
// COFRE DE CONFIGURAÇÃO (lê os dados secretos do arquivo .env)
// ============================================================
// Aqui ficam centralizados TODOS os dados sensíveis (chaves,
// números dos corretores, IDs das planilhas). Eles vêm do
// arquivo .env, que NUNCA vai pro Git. Assim o código não tem
// nada secreto dentro dele.
// ============================================================

import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Carrega o .env de forma robusta: tenta o jeito normal e, por
// segurança, lê o arquivo na mão também (preenche o que faltar).
dotenv.config();
try {
  const envPath = path.join(__dirname, '..', '.env');
  for (const linha of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const igual = linha.indexOf('=');
    if (igual > 0 && !linha.trim().startsWith('#')) {
      const nome = linha.slice(0, igual).trim();
      const valor = linha.slice(igual + 1).trim();
      if (nome && !process.env[nome]) process.env[nome] = valor;
    }
  }
} catch {
  // se não achar o .env, segue com o que tiver no ambiente
}

// Os valores prontos pra usar no resto do sistema
export const CONFIG = {
  anthropicKey: process.env.ANTHROPIC_API_KEY || '',
  twilioSid: process.env.TWILIO_ACCOUNT_SID || '',
  twilioToken: process.env.TWILIO_AUTH_TOKEN || '',
  twilioNumero: process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886',
  painelSenha: process.env.PAINEL_SENHA || 'invista2026',
  sheetImoveisId: process.env.SHEET_IMOVEIS_ID || '',
  sheetTerrenosId: process.env.SHEET_TERRENOS_ID || '',
};

// Corretores cadastrados no .env, no formato:
// CORRETORES=Nome|whatsapp:+55...;Nome2|whatsapp:+55...
export interface CorretorCfg {
  nome: string;
  whatsapp: string;
}

export function lerCorretores(): CorretorCfg[] {
  return (process.env.CORRETORES || '')
    .split(';')
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => {
      const [nome, whatsapp] = p.split('|');
      return { nome: (nome || '').trim(), whatsapp: (whatsapp || '').trim() };
    })
    .filter(c => c.nome && c.whatsapp);
}
