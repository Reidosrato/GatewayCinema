import cors from 'cors';
import express from 'express';
import { limparCabecalhosInternos } from './middlewares/cabecalhos.js';
import { removerPrefixo } from './middlewares/prefixo.js';
import { registrarLogs, requisicaoId } from './middlewares/requisicao.js';
import { criarProxy } from './proxy.js';
import { informacoes, saude, viva } from './saude.js';

export function criarApp(config, { verificarServico } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (config.confiarProxy) app.set('trust proxy', 1);
  app.use(removerPrefixo(config.prefixo));
  app.use(limparCabecalhosInternos);
  app.use(requisicaoId);
  app.use(registrarLogs(config.log));
  app.use(cors({ origin: config.corsOrigens }));
  app.get('/', informacoes);
  app.get('/live', viva);
  app.get('/health', saude(config, verificarServico));
  // Não interpretar o body: o proxy encaminha o stream original.
  app.use(criarProxy(config));
  app.use((_req, res) => res.status(404).json({ statusCode: 404, message: 'Rota não encontrada no gateway' }));
  app.use((erro, _req, res, next) => {
    if (res.headersSent) return next(erro);
    console.error(erro.message);
    res.status(500).json({ statusCode: 500, message: 'Erro interno no gateway' });
  });
  return app;
}
