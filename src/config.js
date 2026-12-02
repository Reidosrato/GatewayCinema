// Configuração por variáveis de ambiente.
export function carregarConfig(env = process.env) {
  const porta = Number(env.PORT ?? 7511);
  const timeoutMs = Number(env.TIMEOUT_MS ?? 3000);
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) throw new Error('PORT inválida');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1) throw new Error('TIMEOUT_MS inválido');
  let filmes = env.FILMES_URL?.trim() || undefined;
  if (filmes) {
    const url = new URL(filmes);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('FILMES_URL deve ser uma origem HTTP(S), opcionalmente com caminho');
    filmes = url.origin + (url.pathname === '/' ? '' : url.pathname.replace(/\/+$/, ''));
  }
  const prefixo = (env.GATEWAY_PREFIXO ?? '/cinema/gateway').trim().replace(/^\/+|\/+$/g, '');
  return { porta, timeoutMs, prefixo: prefixo ? '/' + prefixo : '', servicos: { filmes },
    corsOrigens: (env.CORS_ORIGENS ?? 'http://localhost:3001,http://localhost:7510').split(',').map(s => s.trim()).filter(Boolean),
    confiarProxy: env.TRUST_PROXY === 'true', log: env.LOG !== 'false' };
}
