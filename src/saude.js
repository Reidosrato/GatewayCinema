import { ROTAS } from './rotas.js';

export async function verificarServico(url, timeoutMs = 3000) {
  if (!url) return { status: 'nao-configurado' };
  const controle = new AbortController();
  const espera = setTimeout(() => controle.abort(), timeoutMs);
  try {
    const resposta = await fetch(`${url.replace(/\/+$/, '')}/health`, { signal: controle.signal, redirect: 'manual' });
    // Somente HTTP 200 indica saúde.
    return resposta.status === 200
      ? { status: 'ok', http: resposta.status }
      : { status: 'erro', http: resposta.status };
  } catch {
    return { status: 'indisponivel' };
  } finally {
    clearTimeout(espera);
  }
}

// GET /health: estado do gateway e de cada microsserviço
export function saude(config, verificar = verificarServico) {
  return async (_req, res) => {
    const nomes = Object.keys(config.servicos);
    const resultados = await Promise.all(
      nomes.map(async (nome) => [nome, await verificar(config.servicos[nome], config.timeoutMs)]),
    );
    const servicos = Object.fromEntries(resultados);
    const ok = Object.values(servicos).every((s) => s.status === 'ok');
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degradado', gateway: 'ok', servicos });
  };
}

export const informacoes = (_req, res) =>
  res.json({
    servico: 'cinema-gateway',
    rotas: ROTAS.map((r) => ({ servico: r.servico, prefixos: r.prefixos })),
    saude: '/health',
  });

export const viva = (_req, res) => res.json({ status: 'ok' });
