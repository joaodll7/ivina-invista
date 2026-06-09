// Script rápido que pergunta à Anthropic quais são os limites da sua conta
const path = require('path');
const fs = require('fs');

const envPath = path.join(__dirname, '.env');
const resultado = require('dotenv').config({ path: envPath });

// Diagnóstico: a chave foi carregada?
let apiKey = process.env.ANTHROPIC_API_KEY;
console.log('Arquivo .env encontrado?', fs.existsSync(envPath) ? 'SIM' : 'NÃO');
console.log('dotenv erro?', resultado.error ? resultado.error.message : 'nenhum');
console.log('Chave carregada?', apiKey ? `SIM (${apiKey.length} caracteres)` : 'NÃO');

// Plano B: se o dotenv não pegou, lê o arquivo na mão
if (!apiKey) {
  const linhas = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const linha of linhas) {
    if (linha.startsWith('ANTHROPIC_API_KEY=')) {
      apiKey = linha.replace('ANTHROPIC_API_KEY=', '').trim();
      console.log('Chave lida no Plano B?', apiKey ? 'SIM' : 'NÃO');
    }
  }
}

const AnthropicPkg = require('@anthropic-ai/sdk');
const Anthropic = AnthropicPkg.default || AnthropicPkg.Anthropic || AnthropicPkg;
const client = new Anthropic({ apiKey });

(async () => {
  try {
    const { response } = await client.messages
      .create({
        model: 'claude-sonnet-4-5',
        max_tokens: 16,
        messages: [{ role: 'user', content: 'oi' }],
      })
      .withResponse();

    console.log('\n===== LIMITES DA SUA CONTA ANTHROPIC =====\n');
    for (const [chave, valor] of response.headers.entries()) {
      const c = chave.toLowerCase();
      if (c.includes('ratelimit') || c.includes('retry')) {
        console.log(chave + ' = ' + valor);
      }
    }
    console.log('\n(requests = mensagens por minuto | tokens = "palavras" por minuto)');
  } catch (e) {
    console.error('\n❌ ERRO:', e.status || '', e.message || e);
  }
})();
