
export function carregarConfig(env = process.env) {
  const porta = Number(env.PORT ?? 7511);
  const timeoutMs = Number(env.TIMEOUT_MS ?? 3000);

  if (!Number.isInteger(porta) || porta < 1 || porta > 65535)
    throw new Error('PORT inválida');

  if (!Number.isInteger(timeoutMs) || timeoutMs < 1)
    throw new Error('TIMEOUT_MS inválido');

  function validarUrl(valor, nome) {
    const endereco = valor?.trim() || undefined;

    if (!endereco) return undefined;

    const url = new URL(endereco);

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      throw new Error(
        `${nome} deve ser uma origem HTTP(S), opcionalmente com caminho`
      );
    }

    return url.origin +
      (url.pathname === '/' ? '' : url.pathname.replace(/\/+$/, ''));
  }

  const filmes = validarUrl(env.FILMES_URL, 'FILMES_URL');
  const ingresso = validarUrl(env.INGRESSO_URL, 'INGRESSO_URL');
  const alimentacao = validarUrl(env.ALIMENTACAO_URL, 'ALIMENTACAO_URL');

  const pagamento = validarUrl(env.PAGAMENTO_URL, 'PAGAMENTO_URL');

  const prefixo = (env.GATEWAY_PREFIXO ?? '/cinema/gateway')
    .trim()
    .replace(/^\/+|\/+$/g, '');

  return {
    porta,
    timeoutMs,
    prefixo: prefixo ? '/' + prefixo : '',
    servicos: {
  filmes,
  ...(ingresso ? { ingresso } : {}),
  ...(alimentacao ? { alimentacao } : {}),
  ...(pagamento ? { pagamento } : {})
},
    corsOrigens: (
      env.CORS_ORIGENS ??
      'http://localhost:3001,http://localhost:7510'
    ).split(',').map(s => s.trim()).filter(Boolean),
    confiarProxy: env.TRUST_PROXY === 'true',
    log: env.LOG !== 'false'
  };
}