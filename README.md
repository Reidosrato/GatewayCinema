# Cinema API Gateway

Gateway acadêmico SENAC em Node.js, Express e http-proxy-middleware, adaptado do projeto GatewayVagas. Encaminha requisições HTTP ao microsserviço Cinema Filmes. Não acessa MySQL ou Redis diretamente.

## Arquitetura

Frontend Next.js (7510 → 3001) → Gateway (7511 → 7511) → Backend NestJS (7512 → 7503) → MySQL e Redis.

A porta 7511 e o encaminhamento público `/cinema/gateway` precisam ser confirmados com o SENAC. O gateway aceita caminhos com ou sem esse prefixo. Não há integração com Alimentação ainda.

| GATEWAY_PREFIXO | Prefixo público, padrão /cinema/gateway |

Abra `http://localhost:7511/live`, `/health`, `/filmes`, `/salas`, `/sessoes` e `/cinema/gateway/filmes` na mesma origem. Os testes automatizados usam backend HTTP simulado, sem banco de dados.

Confirme com o SENAC o reverse proxy de `http://academico3.rj.senac.br/cinema/gateway` para a porta 7511. O frontend já utiliza essa URL. Não é necessário alterar seu código para a integração inicial.

| Caminho | Destino |
|---|---|
| `/filmes`, `/filmes/:id` | Cinema Filmes |
| `/salas`, `/salas/:id` | Cinema Filmes |
| `/sessoes`, `/sessoes/:id` | Cinema Filmes |
| `/relatorios/sessoes`, `/relatorios/sessoes/:jobId` | Cinema Filmes |
| `/live` | Processo do gateway |
| `/health` | Saúde do gateway e backend (503 se degradado) |
| `/` | Informações |

Métodos, parâmetros, corpos e respostas são encaminhados sem transformação. Rotas desconhecidas retornam 404; destino indisponível 502; timeout 504; destino não configurado 503.

## Segurança

O backend atual não exige autenticação. O gateway também não exige tokens nem chaves. **Não publique a API sem controle de acesso:** operações administrativas de escrita estão desprotegidas. CORS não é autenticação. Restrinja o acesso à rede autorizada ou implemente autenticação e autorização antes de disponibilizar publicamente. O gateway remove cabeçalhos de identidade internos enviados pelo cliente. Não inclui credenciais reais.

## Configuração

Copie `.env.example` para `.env` (PowerShell: `Copy-Item .env.example .env`).

| Variável | Descrição |
|---|---|
| PORT | Porta do processo (Compose fixa 7511) |
| GATEWAY_PREFIXO | Prefixo público, padrão /cinema/gateway |
| FILMES_URL | URL HTTP do backend, incluindo caminho opcional como `/backcinema` |
| CORS_ORIGENS | Origens separadas por vírgula |
| TIMEOUT_MS | Timeout do backend, padrão 3000 ms |
| TRUST_PROXY | Padrão false; cabeçalhos encaminhados externos são descartados |
| LOG | Ativa logs, padrão true |

### Docker local (Windows)

Inicie primeiro o backend na porta publicada 7512. Use `FILMES_URL=http://host.docker.internal:7512` no .env.

```sh
docker compose up -d --build
docker compose ps
docker compose logs --tail=100
```

### Sem Docker

Node.js 20+ (recomendado 24). Altere FILMES_URL para `http://localhost:7512` se o backend estiver na mesma máquina.

```sh
npm ci
npm test
npm start
```

### Testar

Abra `http://localhost:7511/live`, `/health`, `/filmes`, `/salas`, `/sessoes` e `/cinema/gateway/filmes` na mesma origem. Os testes automatizados usam backend HTTP simulado, sem banco de dados.

## Infisical e Jenkins

Crie a pasta `/cinema-gateway` no ambiente `dev` e configure as variáveis da tabela. Para FILMES_URL, use o endereço confirmado do backend. Se os containers estiverem no mesmo host Linux, `http://host.docker.internal:7512` pode funcionar graças ao extra_hosts do Compose; confirme conectividade. Não assuma que 10.0.0.1 seja o endereço correto.

O Jenkinsfile usa a credencial `tokenjoao` do backend como referência; confirme permissão para a nova pasta ou substitua pelo ID autorizado. Configure um Pipeline script from SCM apontando para o novo repositório Git e branch main. O agente precisa de Docker, Compose, Node/npm e acesso ao Infisical. O pipeline testa, constrói, implanta e verifica o gateway; remove .env ao terminar. Não altera containers de outros projetos. A falha na verificação pós-deploy não executa rollback automático.

Confirme com o SENAC o reverse proxy de `http://academico3.rj.senac.br/cinema/gateway` para a porta 7511. O frontend já utiliza essa URL. Não é necessário alterar seu código para a integração inicial.

## Adicionar microsserviço

Registre a origem em `src/config.js`, os prefixos em `src/rotas.js`, a variável no Compose e no Infisical, e adicione testes. A saúde considera todos os serviços configurados como obrigatórios.

**Observação:** Use `FILMES_URL=http://host.docker.internal:7512/backcinema` no .env quando o backend estiver em `/backcinema`.
