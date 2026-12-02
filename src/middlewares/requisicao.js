import { randomUUID } from 'node:crypto';

// Dá um ID a cada requisição (X-Request-Id) para acompanhar o caminho nos logs de todos os serviços.
export function requisicaoId(req, res, next) {
  req.id = (/^[a-zA-Z0-9._-]{1,128}$/.test(req.headers['x-request-id'] ?? '') ? req.headers['x-request-id'] : randomUUID());
  res.setHeader('x-request-id', req.id);
  next();
}

export function registrarLogs(ativo) {
  return (req, res, next) => {
    if (!ativo) return next();
    const inicio = Date.now();
    res.on('finish', () => {
      const destino = res.locals.servico ? ` -> ${res.locals.servico}` : '';
      console.log(
        `${new Date().toISOString()} [${req.id}] ${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - inicio}ms${destino}`,
      );
    });
    next();
  };
}
