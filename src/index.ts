// Ponto de entrada do servidor — inicia o Express e registra as rotas
import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { CONFIG } from './config';
import { receberMensagem } from './whatsapp';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Permite ler dados enviados pelo Twilio (formato de formulário)
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Rota de teste — para confirmar que o servidor está rodando
app.get('/', (req, res) => {
  res.send('Ívina está online! 🤖');
});

// Rota que o Twilio chama quando chega uma mensagem no WhatsApp
app.post('/webhook', receberMensagem);

// ---------- PAINEL DE LEADS (protegido por senha) ----------
// Acesse: SEU_LINK/painel?chave=SUA_SENHA
function lerArquivo(nome: string): string {
  try {
    const caminho = path.join(__dirname, '..', nome);
    if (fs.existsSync(caminho)) return fs.readFileSync(caminho, 'utf8');
  } catch {}
  return '';
}

app.get('/painel', (req, res) => {
  const senha = CONFIG.painelSenha;
  if (req.query.chave !== senha) {
    res
      .status(401)
      .send('<h2>Acesso negado.</h2><p>Use o link com a senha: /painel?chave=SUA_SENHA</p>');
    return;
  }

  const leads = lerArquivo('leads.txt') || '(nenhum lead ainda)';
  const visitas = lerArquivo('visitas.txt') || '(nenhuma visita ainda)';
  const captacoes = lerArquivo('captacoes.txt') || '(nenhuma captação ainda)';

  const html = `
    <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Painel — Invista Imóveis</title>
      <style>
        body { font-family: Arial, sans-serif; background:#0e1525; color:#e6edf7; margin:0; padding:20px; }
        h1 { color:#4da3ff; }
        .col { background:#172033; border-radius:12px; padding:16px; margin-bottom:20px; }
        .col h2 { margin-top:0; color:#7fd1ff; }
        pre { white-space:pre-wrap; word-break:break-word; font-size:14px; line-height:1.5; }
      </style>
    </head>
    <body>
      <h1>🏠 Painel da Ívina — Invista Imóveis</h1>
      <div class="col"><h2>📝 Leads</h2><pre>${escapar(leads)}</pre></div>
      <div class="col"><h2>📅 Visitas</h2><pre>${escapar(visitas)}</pre></div>
      <div class="col"><h2>🏷️ Captações (quem quer vender)</h2><pre>${escapar(captacoes)}</pre></div>
    </body>
    </html>`;
  res.send(html);
});

// Evita que o conteúdo dos arquivos quebre o HTML
function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

app.listen(PORT, () => {
  console.log(`✅ Servidor rodando na porta ${PORT}`);
  console.log(`📱 Webhook pronto em http://localhost:${PORT}/webhook`);
  console.log(`📊 Painel em http://localhost:${PORT}/painel?chave=${CONFIG.painelSenha}`);
});
