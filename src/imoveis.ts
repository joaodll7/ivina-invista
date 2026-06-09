// ============================================================
// LEITOR DAS PLANILHAS DE IMÓVEIS (Google Sheets API)
// ============================================================
// Lê as duas planilhas usando a CONTA DE SERVIÇO (segura) —
// as planilhas podem ficar privadas, só o bot acessa.
// Atualiza sozinho a cada 10 min.
//
// 🔒 PRIVACIDADE: as colunas DONOS e CORRETOR NÃO são lidas
// nem mostradas. Só usamos dados públicos.
// ============================================================

import path from 'path';
import { sheets as sheetsApi, auth as googleAuth } from '@googleapis/sheets';
import { CONFIG } from './config';

// Autenticação com a conta de serviço.
// - Na hospedagem (nuvem): lê as credenciais da variável GOOGLE_CREDENTIALS_JSON
// - No seu PC (local): lê o arquivo credenciais-google.json
const ESCOPOS = ['https://www.googleapis.com/auth/spreadsheets']; // leitura + escrita (cadastro)
const auth = process.env.GOOGLE_CREDENTIALS_JSON
  ? new googleAuth.GoogleAuth({
      credentials: JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON),
      scopes: ESCOPOS,
    })
  : new googleAuth.GoogleAuth({
      keyFile: path.join(__dirname, '..', 'credenciais-google.json'),
      scopes: ESCOPOS,
    });
const sheets = sheetsApi({ version: 'v4', auth });

// Formato de um imóvel já organizado
export interface Imovel {
  tipo: 'imovel' | 'terreno';
  titulo: string;
  descricao: string;
  valorTexto: string;
  valorNumero: number | null;
  localizacao?: string;
  disponivel: boolean;
}

// Onde os imóveis ficam guardados na memória
let cache: Imovel[] = [];
let carregado = false;

// ---------- Funções auxiliares ----------

// Tira acentos e deixa minúsculo (pra comparar texto sem erro)
function normalizar(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

// Pega o valor de uma célula com segurança (vira texto e tira espaços)
function celula(row: any[], i: number): string {
  return i >= 0 && row[i] != null ? String(row[i]).trim() : '';
}

// Transforma "R$ 1.790.000,00" no número 1790000
function parsePreco(txt: string): number | null {
  if (!txt) return null;
  const limpo = txt.replace(/[^\d.,]/g, '');
  if (!limpo) return null;
  const num = parseFloat(limpo.replace(/\./g, '').replace(',', '.'));
  return isNaN(num) ? null : num;
}

// Descobre um preço máximo a partir do que o cliente pediu
function extrairPrecoMax(texto: string): number | null {
  const t = normalizar(texto);
  let m = t.match(/(\d+[.,]?\d*)\s*(milhao|milhoes|mi)\b/);
  if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1_000_000);
  m = t.match(/(\d+[.,]?\d*)\s*mil\b/);
  if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1_000);
  m = t.match(/(\d{2,3}(?:\.\d{3})+|\d{6,})/);
  if (m) return parseInt(m[1].replace(/\./g, ''), 10);
  return null;
}

// Palavras comuns que não ajudam na busca
const STOPWORDS = new Set([
  'ate', 'de', 'do', 'da', 'no', 'na', 'em', 'com', 'para', 'pra', 'por',
  'quero', 'queria', 'um', 'uma', 'uns', 'mil', 'milhao', 'milhoes', 'reais',
  'imovel', 'imoveis', 'quarto', 'quartos', 'tem', 'que', 'os', 'as',
  'procuro', 'procurando', 'gostaria', 'busco', 'ver', 'opcoes', 'opcao',
]);

// Palavras de TIPO — já tratadas pelo filtro de tipo, NÃO contam como localização
// (assim "casa lago" filtra pelo local "lago", não traz toda casa)
const TIPO_WORDS = new Set([
  'casa', 'casas', 'apartamento', 'apartamentos', 'apto', 'aptos', 'ape', 'apes',
  'cobertura', 'coberturas', 'flat', 'kitnet', 'sobrado', 'duplex', 'mobiliado',
  'terreno', 'terrenos', 'lote', 'lotes', 'chacara', 'sitio', 'fazenda', 'gleba',
  'residencia', 'moradia', 'morar',
]);

// ---------- Carregamento das planilhas (via API) ----------

// Lê todas as linhas da PRIMEIRA aba de uma planilha
async function lerLinhas(spreadsheetId: string): Promise<string[][]> {
  if (!spreadsheetId) return [];
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const primeiraAba = meta.data.sheets?.[0]?.properties?.title || 'Página1';
  const resp = await sheets.spreadsheets.values.get({ spreadsheetId, range: primeiraAba });
  return (resp.data.values as string[][]) || [];
}

async function carregarPlanilha(spreadsheetId: string, tipo: 'imovel' | 'terreno'): Promise<Imovel[]> {
  const linhas = await lerLinhas(spreadsheetId);
  if (linhas.length < 2) return [];

  const cabec = linhas[0].map(h => normalizar(h));
  const idx = (nome: string) => cabec.findIndex(h => h.includes(nome));

  const out: Imovel[] = [];
  for (let i = 1; i < linhas.length; i++) {
    const row = linhas[i];
    if (!row || row.every(c => !c || !String(c).trim())) continue;

    if (tipo === 'imovel') {
      const titulo = celula(row, idx('imove'));
      if (!titulo) continue;
      const valorTexto = celula(row, idx('valor'));
      // 🔒 NÃO lemos as colunas DONOS nem CORRETOR de propósito.
      out.push({
        tipo,
        titulo,
        descricao: celula(row, idx('descric')),
        valorTexto: valorTexto || 'Valor sob consulta',
        valorNumero: parsePreco(valorTexto),
        disponivel: true,
      });
    } else {
      const titulo = celula(row, idx('nome'));
      if (!titulo) continue;
      const area = celula(row, idx('area'));
      const precoTxt = celula(row, idx('preco'));
      const obs = celula(row, idx('observ'));
      const partes = [area ? `Área: ${area}` : '', obs].filter(Boolean);
      out.push({
        tipo,
        titulo,
        descricao: partes.join(' | '),
        valorTexto: precoTxt || 'Valor sob consulta',
        valorNumero: parsePreco(precoTxt),
        localizacao: celula(row, idx('localiz')) || undefined,
        disponivel: normalizar(celula(row, idx('dispon'))) !== 'nao',
      });
    }
  }
  return out;
}

// Recarrega as duas planilhas e atualiza a memória
export async function recarregar(): Promise<void> {
  try {
    const [imoveis, terrenos] = await Promise.all([
      carregarPlanilha(CONFIG.sheetImoveisId, 'imovel'),
      carregarPlanilha(CONFIG.sheetTerrenosId, 'terreno'),
    ]);
    cache = [...imoveis, ...terrenos];
    carregado = true;
    console.log(
      `🏠 Imóveis carregados: ${imoveis.length} imóveis + ${terrenos.length} terrenos = ${cache.length} no total.`
    );
  } catch (e: any) {
    console.error('❌ Erro ao carregar as planilhas:', e?.message || e);
  }
}

async function garantirCarregado(): Promise<void> {
  if (!carregado) await recarregar();
}

// ---------- Busca ----------

export async function buscarImoveis(criterios: string): Promise<Imovel[]> {
  await garantirCarregado();

  const precoMax = extrairPrecoMax(criterios);
  // Palavras de LOCALIZAÇÃO/características (tira tipo, stopwords e números)
  const palavras = normalizar(criterios)
    .split(/\s+/)
    .filter(p => p.length > 2 && !STOPWORDS.has(p) && !TIPO_WORDS.has(p) && !/^\d+$/.test(p));

  let candidatos = cache.filter(im => im.disponivel);

  // 🔑 FILTRO DE TIPO — imóvel (casa/apto) é DIFERENTE de terreno. Nunca misturar!
  const t = normalizar(criterios);
  const querTerreno = /\b(terreno|terrenos|lote|lotes|chacara|sitio|fazenda|gleba)\b/.test(t);
  const querResidencia = /\b(casa|casas|apartamento|apartamentos|apto|aptos|ape|cobertura|coberturas|flat|kitnet|sobrado|duplex|mobiliado|imovel|imoveis|morar|moradia|residencia)\b/.test(t);
  if (querTerreno && !querResidencia) {
    candidatos = candidatos.filter(im => im.tipo === 'terreno');
  } else if (querResidencia && !querTerreno) {
    candidatos = candidatos.filter(im => im.tipo === 'imovel');

    // Refino dentro de "imóvel": casa x apartamento x cobertura
    const querCasa = /\bcasa\b/.test(t);
    const querApto = /\b(apartamento|apartamentos|apto|aptos|ape|apes|flat|kitnet)\b/.test(t);
    const querCobertura = /\bcobertura/.test(t);
    if (querCasa && !querApto && !querCobertura) {
      candidatos = candidatos.filter(im => /\bcasa\b/.test(normalizar(im.titulo)));
    } else if (querApto && !querCasa && !querCobertura) {
      candidatos = candidatos.filter(im => /\b(apartamento|apto|flat)\b/.test(normalizar(im.titulo)));
    } else if (querCobertura && !querCasa && !querApto) {
      candidatos = candidatos.filter(im => /cobertura/.test(normalizar(im.titulo)));
    }
  }

  if (precoMax) {
    candidatos = candidatos.filter(im => im.valorNumero == null || im.valorNumero <= precoMax);
  }

  const comNota = candidatos.map(im => {
    const texto = normalizar(`${im.titulo} ${im.descricao}`);
    let nota = 0;
    for (const p of palavras) if (texto.includes(p)) nota++;
    return { im, nota };
  });

  // Exige que TODAS as palavras do pedido batam (bairro exato, sem confundir lugares)
  const resultado = comNota.filter(r => r.nota === palavras.length);

  resultado.sort((a, b) => b.nota - a.nota);
  return resultado.map(r => r.im);
}

// Monta a lista numerada dos imóveis (numera a partir de "inicio")
export function formatarImoveis(lista: Imovel[], inicio = 0): string {
  if (!lista.length) return '';
  return lista
    .map((im, i) => {
      const linhas = [`${inicio + i + 1}. ${im.titulo}`];
      if (im.descricao) linhas.push(im.descricao);
      linhas.push(`Valor: ${im.valorTexto}`);
      if (im.localizacao) linhas.push(`Localização: ${im.localizacao}`);
      return linhas.join('\n');
    })
    .join('\n\n');
}

// ---------- Cadastro de imóvel pela equipe (escreve na planilha) ----------
export async function cadastrarImovel(dados: {
  tipo: string;
  local: string;
  area: string;
  preco: string;
  descricao: string;
}): Promise<boolean> {
  const ehTerreno = /terreno|lote|chacara|sitio|fazenda|gleba/.test(normalizar(dados.tipo));
  const spreadsheetId = ehTerreno ? CONFIG.sheetTerrenosId : CONFIG.sheetImoveisId;

  // Descobre a aba e o cabeçalho pra encaixar os valores nas colunas certas
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const aba = meta.data.sheets?.[0]?.properties?.title || 'Página1';
  const respH = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${aba}!1:1` });
  const header = (respH.data.values?.[0] as string[]) || [];
  const cabec = header.map(h => normalizar(h));
  const col = (nome: string) => cabec.findIndex(h => h.includes(nome));

  const row: string[] = new Array(Math.max(header.length, 1)).fill('');
  const set = (i: number, v: string) => { if (i >= 0) row[i] = v; };

  if (ehTerreno) {
    set(col('nome'), `Terreno ${dados.local}`.trim());
    set(col('area'), dados.area);
    set(col('localiz'), dados.local);
    set(col('dispon'), 'sim');
    set(col('preco'), dados.preco);
    set(col('observ'), dados.descricao);
  } else {
    // Título começa pelo tipo + local, pra busca por tipo e bairro funcionar
    set(col('imove'), `${dados.tipo} ${dados.local}`.trim());
    set(col('descric'), [dados.area, dados.descricao].filter(Boolean).join(' | '));
    set(col('valor'), dados.preco);
  }

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: aba,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [row] },
  });

  await recarregar(); // já fica disponível na busca na hora
  return true;
}

// ---------- Inicialização ----------
recarregar();
setInterval(recarregar, 10 * 60 * 1000);
