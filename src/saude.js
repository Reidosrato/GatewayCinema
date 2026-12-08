import { ROTAS } from './rotas.js';

export async function verificarServico(url, timeoutMs = 3000) {
  if (!url) return { status: 'nao-configurado' };
  const controle = new AbortController();
  const espera = setTimeout(() => controle.abort(), timeoutMs);
  try {
    const resposta = await fetch(`${url.replace(/\/+$/, '')}/health`, { signal: controle.signal, redirect: 'manual' });
    return resposta.status === 200
      ? { status: 'ok', http: resposta.status }
      : { status: 'erro', http: resposta.status };
  } catch {
    return { status: 'indisponivel' };
  } finally {
    clearTimeout(espera);
  }
}

export function saude(config, verificar = verificarServico) {
  return async (_req, res) => {
    const nomes = Object.keys(config.servicos);
    const resultados = await Promise.all(
      nomes.map(async (nome) => [nome, await verificar(config.servicos[nome], config.timeoutMs)]),
    );
    const servicos = Object.fromEntries(resultados);
    
    const configuredServices = Object.keys(servicos).length;
    const availableServices = Object.values(servicos).filter((s) => s.status === 'ok').length;
    
    const hasConfiguredServices = configuredServices > 0;
    const allConfiguredServicesAvailable = Object.values(servicos).every((s) => s.status === 'ok' || s.status === 'nao-configurado');
    
    const gatewayHealth = 'ok';
    const overallStatus = hasConfiguredServices ? (allConfiguredServicesAvailable ? 'ok' : 'degradado') : 'ok';
    
    res.status(200).json({ 
      status: overallStatus, 
      gateway: gatewayHealth, 
      servicos,
      observacao: overallStatus === 'degradado' ? 'Alguns microsserviços estão indisponíveis, mas o gateway está funcionando' : 'Gateway operacional'
    });
  };
}

export const informacoes = (_req, res) =>
  res.json({
    servico: 'cinema-gateway',
    rotas: ROTAS.map((r) => ({ servico: r.servico, prefixos: r.prefixos })),
    saude: '/health',
  });

export const viva = (_req, res) => res.json({ status: 'ok' });