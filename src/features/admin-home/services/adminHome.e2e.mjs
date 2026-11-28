import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';
import pg from 'pg';
import { SignJWT } from 'jose';

const base = 'http://localhost:5173';
const config = parseEnv(await readFile('.env', 'utf8'));
const dbUrl = new URL(config.DATABASE_URL);
assert.equal(dbUrl.protocol, 'postgresql:');
assert.equal(dbUrl.hostname, '127.0.0.1');
assert.equal(dbUrl.port, '55432');
assert.equal(dbUrl.pathname, '/imperio_admin_home_e2e');
assert.ok(!dbUrl.search && !dbUrl.hash, 'Use a URL do banco isolado sem parâmetros adicionais.');
const { ADMIN_HOME_EMAIL: email, ADMIN_HOME_PASSWORD: password } =
  parseEnv(await readFile('.env.admin-home-admin', 'utf8'));
assert.equal(email, 'admin-e2e@example.test');
assert.ok(password?.length >= 12, 'Conta de teste ausente.');

async function request(path, status, { method = 'GET', cookie, json, body } = {}) {
  const headers = new Headers();
  if (cookie) headers.set('Cookie', cookie);
  if (json !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch(base + path, {
    method, headers, body: json === undefined ? body : JSON.stringify(json),
  });
  assert.equal(response.status, status, method + ' ' + path);
  return response;
}

function multipart(file, type) {
  const form = new FormData();
  form.append('file', new Blob([file], { type }), 'fixture');
  return form;
}

test('Fastify, proxy Vite e PostgreSQL isolado', async t => {
  const db = new pg.Pool({ connectionString: config.DATABASE_URL });
  t.after(() => db.end());
  assert.deepEqual(await (await request('/api/health', 200)).json(), { status: 'ok' });
  const before = await (await request('/api/site', 200)).json();
  const { rows: [state] } = await db.query(`
    SELECT current_database() AS name, current_setting('server_version') AS version,
           current_setting('data_directory') AS directory, versao_publicada AS published
    FROM site_estado WHERE id = 1
  `);
  assert.equal(state.name, 'imperio_admin_home_e2e');
  assert.ok(resolve(state.directory) === resolve('.env.admin-home-data/pg'), 'O cluster deve ser o criado para os testes.');
  assert.equal(state.published, before.id);
  const login = (senha, status) => request('/api/auth/login', status, { method: 'POST', json: { email, senha } });
  let cookie;
  let admin;
  await t.test('credenciais, cookie, autorização, sessão inválida e expirada', async () => {
    await login('senha-incorreta', 401);
    const auth = await login(password, 200);
    const header = auth.headers.get('set-cookie');
    assert.ok(/HttpOnly/i.test(header), 'Cookie deve ser HttpOnly.');
    assert.ok(/SameSite=Strict/i.test(header), 'Cookie deve usar SameSite=Strict.');
    assert.ok(/Max-Age=28800/i.test(header), 'Cookie deve durar oito horas.');
    cookie = header.split(';')[0];
    admin = await (await request('/api/auth/me', 200, { cookie })).json();
    assert.equal(admin.email, email);
    const { rows: [localAdmin] } = await db.query('SELECT id FROM admins WHERE email=$1 AND ativo=true', [email]);
    assert.ok(localAdmin && admin.id === localAdmin.id, 'A API deve usar a conta do banco isolado.');
    await request('/api/auth/me', 401, { cookie: 'session=invalid' });
    const expired = await new SignJWT({ role: 'admin' }).setProtectedHeader({ alg: 'HS256' })
      .setSubject(admin.id).setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(config.JWT_SECRET));
    await request('/api/auth/me', 401, { cookie: 'session=' + expired });
    await request('/api/admin/draft', 401);
    await request('/api/admin/draft', 401, { method: 'PUT', json: { conteudo: {} } });
    await request('/api/admin/publish', 401, { method: 'POST' });
    await request('/api/admin/media', 401, { method: 'POST', body: multipart('fixture', 'image/png') });
  });

  let media;
  await t.test('uploads PNG, JPEG e WebP, recuperação dos bytes e rejeições 415/413', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+pHs0AAAAASUVORK5CYII=', 'base64');
    const jpeg = await readFile('public/logo.jpeg');
    // Imagem de 2 × 2 exportada pelo canvas do Chrome.
    const webp = Buffer.from('UklGRj4AAABXRUJQVlA4IDIAAADwAQCdASoCAAIAAUAmJaACdLoB+AAEgwAA/vDNo/+K3/Fb/it//Fb//SbPE2eJs+OYAA==', 'base64');
    const upload = (status, bytes, type) => request('/api/admin/media', status, {
      cookie, method: 'POST', body: multipart(bytes, type),
    });
    for (const [type, extension, bytes] of [
      ['image/png', '.png', png], ['image/jpeg', '.jpg', jpeg], ['image/webp', '.webp', webp],
    ]) {
      const uploaded = await (await upload(200, bytes, type)).json();
      assert.ok(uploaded.url.endsWith(extension));
      const response = await request(uploaded.url, 200);
      assert.equal(response.headers.get('content-type'), type);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
      if (type === 'image/png') media = uploaded;
    }
    await upload(415, 'fixture', 'image/svg+xml');
    await upload(415, 'fixture', 'image/png');
    const oversizedPng = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024 + 1 - png.length)]);
    await upload(413, oversizedPng, 'image/png');
  });

  await t.test('os sete módulos persistem em JSONB e rascunho posterior isola a publicação', async () => {
    const readDraft = async () => (await request('/api/admin/draft', 200, { cookie })).json();
    await request('/api/admin/draft', 400, { method: 'PUT', cookie, json: { conteudo: [] } });
    const write = async conteudo => (await request('/api/admin/draft', 200, {
      method: 'PUT', cookie, json: { conteudo },
    })).json();
    const initial = await readDraft();
    const snapshot = {
      ...initial.conteudo,
      banner: { ...initial.conteudo.banner, titulo: 'Banner E2E', ativo: true, imagem: media.url },
      apresentacao: { ...initial.conteudo.apresentacao, titulo: 'Academia E2E',
        diferenciais: [{ id: 'estrutura', titulo: 'Estrutura de teste', ativo: true }] },
      planos: [{ id: 'mensal', nome: 'Mensal E2E', valor: '89,90', ativo: true, ordem: 0, campo_extra: true }],
      galeria: [{ id: media.id, midia_id: media.id, imagem: media.url, legenda: 'Foto E2E', visivel: true, ordem: 0 }],
      contato: { ...initial.conteudo.contato, whatsapp: '(91) 90000-0000', link_whatsapp: 'https://wa.me/5591900000000',
        horarios: 'Seg a sex, 06h às 22h' },
      config_visual: { ...initial.conteudo.config_visual, gold: '#ffc21a' },
      extensao_e2e: { preservar: ['valor', { a: true }] },
    };
    const saved = await write(snapshot);
    assert.deepEqual(await readDraft(), { id: saved.id, conteudo: snapshot });
    const { rows: [persisted] } = await db.query('SELECT conteudo, status FROM versoes_site WHERE id=$1', [saved.id]);
    assert.deepEqual(persisted, { conteudo: snapshot, status: 'rascunho' });
    assert.deepEqual(await (await request('/api/site', 200)).json(), before);
    const published = await (await request('/api/admin/publish', 200, { method: 'POST', cookie })).json();
    assert.equal(published.id, saved.id);
    assert.deepEqual(await (await request('/api/site', 200)).json(), { id: saved.id, conteudo: snapshot });
    await request('/api/admin/publish', 409, { method: 'POST', cookie });
    const working = await readDraft();
    assert.deepEqual(working, { id: null, conteudo: snapshot });
    const updated = { ...working.conteudo, banner: { ...working.conteudo.banner, titulo: 'Rascunho posterior E2E' } };
    const next = await write(updated);
    assert.deepEqual(await readDraft(), { id: next.id, conteudo: updated });
    assert.deepEqual(await (await request('/api/site', 200)).json(), { id: saved.id, conteudo: snapshot });

    const concurrent = await Promise.all([
      write({ ...updated, concorrencia_e2e: 'primeiro' }),
      write({ ...updated, concorrencia_e2e: 'segundo' }),
    ]);
    assert.deepEqual(concurrent, [{ id: next.id }, { id: next.id }]);
    const { rows: [draft] } = await db.query("SELECT count(*)::int AS total FROM versoes_site WHERE status='rascunho'");
    assert.equal(draft.total, 1);
    assert.match((await readDraft()).conteudo.concorrencia_e2e, /^(primeiro|segundo)$/);
    assert.deepEqual(await (await request('/api/site', 200)).json(), { id: saved.id, conteudo: snapshot });
  });

  await t.test('logout instrui o navegador a limpar o cookie', async () => {
    const result = await request('/api/auth/logout', 200, { cookie, method: 'POST' });
    assert.match(result.headers.get('set-cookie'), /session=;.*(?:Max-Age=0|Expires=)/i);
    await request('/api/auth/me', 401);
  });
});
