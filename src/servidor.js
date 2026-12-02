import 'dotenv/config';
import { criarApp } from './app.js';
import { carregarConfig } from './config.js';
const config = carregarConfig();
if (!config.servicos.filmes) throw new Error('Defina FILMES_URL');
const servidor = criarApp(config).listen(config.porta, '0.0.0.0', () => {
  console.log(`Cinema Gateway rodando na porta ${config.porta}`);
  console.warn('Atenção: integração acadêmica sem autenticação. Restrinja o acesso.');
});
for (const sinal of ['SIGTERM', 'SIGINT']) process.once(sinal, () => {
  setTimeout(() => process.exit(1), 10000).unref();
  servidor.close(() => process.exit(0));
});
