
// Cada prefixo pertence a um microsserviço.
export const ROTAS = [
  {
    servico: 'filmes',
    prefixos: [
      '/filmes',
      '/salas',
      '/sessoes',
      '/relatorios'
    ]
  },
  {
    servico: 'ingresso',
    prefixos: [
      '/assentos',
      '/assentos-reservas',
      '/precos',
      '/reservas',
      '/tickets'
    ]
  },
  {
    servico: 'alimentacao',
    prefixos: [
      '/produto',
      '/produto-tipo',
      '/combo',
      '/pedido'
    ]
  }
];

export function resolverServico(caminho) {
  return ROTAS.find(r =>
    r.prefixos.some(p =>
      caminho === p || caminho.startsWith(p + '/')
    )
  )?.servico ?? null;
}
