// ============================================================
// ESTEIRA (RODÍZIO) DOS CORRETORES
// ============================================================
// Os corretores vêm do cofre (.env), na variável CORRETORES.
// O código NÃO guarda número de telefone de ninguém.
// A ORDEM no .env é a ordem do rodízio (Lincoln → João → Aguinaldo).
// ============================================================

import { lerCorretores } from './config';

export interface Corretor {
  nome: string;
  whatsapp: string; // whatsapp:+5585999998888
}

// Lista carregada do cofre (.env)
export const CORRETORES: Corretor[] = lerCorretores();

// Controla de quem é a vez (em memória — reinicia junto com o bot)
let indiceRodizio = 0;

// Pega o próximo corretor da esteira e passa a vez pro seguinte
export function proximoCorretor(): Corretor | null {
  if (CORRETORES.length === 0) return null;
  const corretor = CORRETORES[indiceRodizio % CORRETORES.length];
  indiceRodizio++;
  return corretor;
}

// Confere se o número do corretor é válido (pra evitar enviar errado)
export function corretorValido(c: Corretor): boolean {
  return /^whatsapp:\+\d{8,}$/.test(c.whatsapp);
}
