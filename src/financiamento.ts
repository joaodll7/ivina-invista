// ============================================================
// BANCO DE DADOS DE FINANCIAMENTO DOS PRINCIPAIS BANCOS
// ============================================================
// Aqui ficam os links oficiais de simulação e a lista de
// documentos de cada banco. Se algum link mudar no futuro,
// é só atualizar aqui — o resto do bot continua funcionando.
// ============================================================

// Formato dos dados de cada banco
export interface Banco {
  nome: string;              // Nome que aparece pro cliente
  link: string;             // Link oficial de simulação
  observacao: string;       // Diferencial do banco (1 linha)
}

// Os 5 bancos — a "chave" (caixa, itau...) é como o código identifica o banco
export const BANCOS: Record<string, Banco> = {
  caixa: {
    nome: 'Caixa',
    link: 'https://www.caixa.gov.br/voce/habitacao/Paginas/default.aspx',
    observacao: 'A melhor para Minha Casa Minha Vida e para usar o FGTS.',
  },
  bradesco: {
    nome: 'Bradesco',
    link: 'https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/encontre-seu-credito/simuladores-imoveis.shtm',
    observacao: 'Processo 100% digital pelo app ou internet banking.',
  },
  itau: {
    nome: 'Itaú',
    link: 'https://www.itau.com.br/emprestimos-financiamentos/credito-imobiliario/simulador/',
    observacao: 'Resposta da proposta em até 1 hora para alguns valores.',
  },
  santander: {
    nome: 'Santander',
    link: 'https://www.santander.com.br/creditos-e-financiamentos/para-sua-casa/credito-imobiliario',
    observacao: 'Financia até 80% do imóvel em até 35 anos.',
  },
  inter: {
    nome: 'Inter',
    link: 'https://inter.co/pra-voce/financiamento-imobiliario/residencial/',
    observacao: 'Tudo online pelo app, com liberação rápida.',
  },
};

// ============================================================
// DOCUMENTOS NECESSÁRIOS (vale para todos os bancos)
// A base é a mesma; cada banco pode pedir algo a mais.
// ============================================================

const DOCUMENTOS_PESSOAIS = [
  'RG e CPF (ou CNH) — do comprador e do cônjuge, se houver',
  'Comprovante de estado civil (certidão de nascimento ou de casamento)',
  'Comprovante de endereço atualizado (últimos 90 dias)',
  'Comprovante de renda (3 últimos holerites; autônomo: extrato bancário)',
  'Carteira de trabalho ou declaração do empregador',
  'Última declaração de Imposto de Renda com o recibo de entrega',
  'Extrato do FGTS (somente se for usar o FGTS)',
];

const DOCUMENTOS_IMOVEL = [
  'Matrícula atualizada do imóvel (Cartório de Registro de Imóveis)',
  'Certidão negativa de ônus do imóvel',
  'IPTU do ano vigente (carnê ou espelho)',
];

// Monta a mensagem completa de documentos para um banco específico
export function mensagemDocumentos(chaveBanco: string): string | null {
  const banco = BANCOS[chaveBanco];
  if (!banco) return null;

  // Junta os documentos numa lista com tracinho
  const pessoais = DOCUMENTOS_PESSOAIS.map(d => `• ${d}`).join('\n');
  const imovel = DOCUMENTOS_IMOVEL.map(d => `• ${d}`).join('\n');

  return (
    `Perfeito! Financiamento pela ${banco.nome} 🏦\n` +
    `${banco.observacao}\n\n` +
    `🔗 Simulação oficial: ${banco.link}\n\n` +
    `📄 *Documentos necessários:*\n\n` +
    `*Seus documentos:*\n${pessoais}\n\n` +
    `*Documentos do imóvel:*\n${imovel}\n\n` +
    `🔒 Suas informações são totalmente privadas e sigilosas (LGPD). ` +
    `Os documentos são enviados direto pelo canal oficial do banco — ` +
    `a gente não guarda nada disso aqui no chat.\n\n` +
    `E o melhor: a Invista te acompanha em todo o processo *gratuitamente*! 😊`
  );
}

// Lista os nomes dos bancos (para a Ívina oferecer as opções)
export function listaDeBancos(): string {
  return Object.values(BANCOS).map(b => b.nome).join(', ');
}
