export function limparCabecalhosInternos(req, _res, next) {
  for (const nome of ['x-usuario-id', 'x-usuario-papel', 'x-api-key', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-forwarded-port', 'forwarded']) delete req.headers[nome];
  next();
}
