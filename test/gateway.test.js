import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { carregarConfig } from '../src/config.js';
let backend, url, app;
let health = 200;
before(async () => {
  backend = createServer(async (req, res) => {
    if (req.url === '/health' || req.url === '/backcinema/health') { res.writeHead(health); return res.end(); }
    if (req.url === '/filmes/lento') return;
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    res.writeHead(req.url === '/filmes/erro' ? 422 : req.method === 'POST' ? 201 : 200, {'content-type':'application/json'});
    res.end(JSON.stringify({ url:req.url, method:req.method, body:Buffer.concat(chunks).toString(), headers:req.headers }));
  });
  await new Promise(resolve => backend.listen(0,'127.0.0.1',resolve));
  url = `http://127.0.0.1:${backend.address().port}`;
  app = criarApp(carregarConfig({FILMES_URL:url, LOG:'false', TIMEOUT_MS:'200'}));
});
after(async () => { backend.closeAllConnections(); await new Promise(resolve => backend.close(resolve)); });
test('configuração inválida', () => { assert.throws(()=>carregarConfig({PORT:'abc'})); assert.throws(()=>carregarConfig({FILMES_URL:'ftp://example.com'})); });
test('liveness', async()=>{await request(app).get('/live').expect(200);});
test('health saudável', async()=>{await request(app).get('/health').expect(200);});
test('health rejeita 401, 404 e 503', async()=>{try {for(const status of [401,404,503]) {health=status; await request(app).get('/health').expect(503);}} finally {health=200;}});
test('serviço não configurado', async()=>{const a=criarApp(carregarConfig({LOG:'false'})); await request(a).get('/health').expect(503); await request(a).get('/filmes').expect(503); await request(a).get('/live').expect(200);});
for(const path of ['/filmes','/filmes/1','/salas','/sessoes','/relatorios/sessoes/1','/cinema/gateway/filmes?pagina=2']) test(`GET ${path}`,async()=>{const r=await request(app).get(path).expect(200);assert.equal(r.body.url,path.replace('/cinema/gateway',''));});
for(const method of ['post','patch','delete']) test(`${method} preserva método e corpo`,async()=>{const r=await request(app)[method]('/filmes/1').send({titulo:'Cinema'}).expect(method==='post'?201:200);assert.equal(r.body.method,method.toUpperCase());assert.deepEqual(JSON.parse(r.body.body),{titulo:'Cinema'});});
test('POST relatório',async()=>{await request(app).post('/relatorios/sessoes').send({}).expect(201);});
test('preserva erro do backend',async()=>{await request(app).get('/filmes/erro').expect(422);});
test('remove cabeçalhos internos e encaminha ID',async()=>{const r=await request(app).get('/filmes').set('x-api-key','fake').set('x-usuario-id','fake').set('x-usuario-papel','fake').set('x-request-id','teste-123').expect(200);for(const h of ['x-api-key','x-usuario-id','x-usuario-papel']) assert.equal(r.body.headers[h],undefined);assert.equal(r.body.headers['x-request-id'],'teste-123');});
test('rota desconhecida',async()=>{await request(app).get('/filmesXYZ').expect(404);});
test('backend indisponível',async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;await new Promise(r=>s.close(r));const a=criarApp(carregarConfig({FILMES_URL:`http://127.0.0.1:${port}`,LOG:'false'}));await request(a).get('/filmes').expect(502);});
test('timeout',async()=>{await request(app).get('/filmes/lento').expect(504);});
test('encaminha caminho /backcinema ao backend', async()=>{const a=criarApp(carregarConfig({FILMES_URL:`${url}/backcinema`,LOG:'false',TIMEOUT_MS:'200'}));const r=await request(a).get('/filmes').expect(200);assert.equal(r.body.url,'/backcinema/filmes');});

test('Ingresso encaminha rotas corretamente', async () => {
  const a = criarApp(carregarConfig({
    FILMES_URL: `${url}/backcinema`,
    INGRESSO_URL: url,
    LOG: 'false'
  }));

  for (const path of [
    '/assentos',
    '/assentos-reservas',
    '/precos',
    '/reservas',
    '/tickets'
  ]) {
    const r = await request(a)
      .get(`/cinema/gateway${path}`)
      .expect(200);

    assert.equal(r.body.url, path);
  }

  const filmes = await request(a)
    .get('/cinema/gateway/filmes')
    .expect(200);

  assert.equal(filmes.body.url, '/backcinema/filmes');
});

test('Ingresso nao configurado preserva Filmes', async () => {
  await request(app).get('/assentos').expect(503);
  await request(app).get('/filmes').expect(200);
});

test('Ingresso preserva query strings', async () => {
  const a = criarApp(carregarConfig({
    FILMES_URL: url,
    INGRESSO_URL: url,
    LOG: 'false'
  }));

  const r = await request(a)
    .get('/cinema/gateway/assentos?sala_id=1')
    .expect(200);

  assert.equal(r.body.url, '/assentos?sala_id=1');
});

test('Alimentacao encaminha rotas corretamente', async () => {
  const a = criarApp(carregarConfig({
    FILMES_URL: `${url}/backcinema`,
    INGRESSO_URL: url,
    ALIMENTACAO_URL: `${url}/alimentacao`,
    LOG: 'false'
  }));

  for (const path of [
    '/produto',
    '/produto-tipo',
    '/combo',
    '/pedido'
  ]) {
    const r = await request(a)
      .get(`/cinema/gateway${path}`)
      .expect(200);

    assert.equal(r.body.url, `/alimentacao${path}`);
  }
});

test('Alimentacao nao interfere em Filmes e Ingresso', async () => {
  const a = criarApp(carregarConfig({
    FILMES_URL: `${url}/backcinema`,
    INGRESSO_URL: url,
    ALIMENTACAO_URL: `${url}/alimentacao`,
    LOG: 'false'
  }));

  const filmes = await request(a)
    .get('/cinema/gateway/filmes')
    .expect(200);

  assert.equal(filmes.body.url, '/backcinema/filmes');

  const ingresso = await request(a)
    .get('/cinema/gateway/tickets')
    .expect(200);

  assert.equal(ingresso.body.url, '/tickets');
});

test('Alimentacao nao configurada preserva Filmes', async () => {
  await request(app).get('/produto').expect(503);
  await request(app).get('/filmes').expect(200);
});

test('Alimentacao preserva query strings', async () => {
  const a = criarApp(carregarConfig({
    FILMES_URL: url,
    ALIMENTACAO_URL: `${url}/alimentacao`,
    LOG: 'false'
  }));

  const r = await request(a)
    .get('/cinema/gateway/produto?status=1')
    .expect(200);

  assert.equal(r.body.url, '/alimentacao/produto?status=1');
});


