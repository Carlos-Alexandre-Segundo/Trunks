import assert from 'node:assert/strict';
import test from 'node:test';
import { handleAPI, youtubeURL } from '../src/server/api.ts';
import { readSession } from '../src/server/auth.ts';
import { fights } from '../src/lib/fights.ts';
if (process.env.TEST_DATABASE_URL) {
  if (process.env.TEST_DATABASE_URL === process.env.DATABASE_URL)
    throw new Error('Use um banco SQL Server exclusivo para testes.');
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
process.env.ADMIN_PASSWORD = 'test-password-long-enough';
process.env.SESSION_SECRET = 'test-secret-at-least-thirty-two-characters';
const request = (
  path: string,
  method = 'GET',
  body?: unknown,
  cookie = '',
  origin = 'http://localhost:3000',
) =>
  new Request('http://localhost:3000' + path, {
    method,
    headers: { 'Content-Type': 'application/json', origin, cookie },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
test(
  'migração preserva planos, solicitações, autorização e vídeos',
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    assert.equal((await handleAPI(request('/api/admin/plans'))).status, 403);
    const forged = request('/api/admin/plans');
    forged.headers.set('oai-authenticated-user-email', 'owner@sites.test');
    assert.equal((await handleAPI(forged)).status, 403);
    assert.equal(
      (
        await handleAPI(
          request(
            '/api/admin-login',
            'POST',
            { password: process.env.ADMIN_PASSWORD },
            '',
            'https://evil.test',
          ),
        )
      ).status,
      403,
    );
    assert.equal(
      (await handleAPI(request('/api/admin-login', 'POST', { password: 'wrong' }))).status,
      401,
    );
    const normalized = request(
      '/api/admin-login',
      'POST',
      { password: process.env.ADMIN_PASSWORD },
      '',
      'http://127.0.0.1:3000',
    );
    normalized.headers.set('host', '127.0.0.1:3000');
    assert.equal((await handleAPI(normalized)).status, 200);
    const login = await handleAPI(
      request('/api/admin-login', 'POST', { password: process.env.ADMIN_PASSWORD }),
    );
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie')!;
    assert(cookie.includes('HttpOnly'));
    assert(cookie.includes('SameSite=Strict'));
    assert.equal(readSession(request('/api/session', 'GET', undefined, cookie))?.admin, true);
    assert.equal(
      readSession(
        request(
          '/api/session',
          'GET',
          undefined,
          cookie.replace('trunks-session=', 'trunks-session=x'),
        ),
      ),
      null,
    );
    const plan = {
      title: 'Plano de teste',
      modality: 'Boxe',
      format: 'Individual',
      schedule: 'Segunda 18h',
      frequency: '1 aula/semana',
      price_cents: 12550,
      billing: 'Mensal',
      location: 'Local de teste',
      active: true,
    };
    assert.equal(
      (await handleAPI(request('/api/admin/plans', 'POST', { ...plan, price_cents: -1 }, cookie)))
        .status,
      400,
    );
    assert.equal((await handleAPI(request('/api/admin/plans', 'POST', null, cookie))).status, 400);
    const saved = await handleAPI(request('/api/admin/plans', 'POST', plan, cookie));
    assert.equal(saved.status, 200);
    const { id } = await saved.json();
    let catalog = await (await handleAPI(request('/api/catalog'))).json();
    assert.equal(catalog.plans[0].price_cents, 12550);
    const lead = {
      name: 'Aluno de teste',
      contact: 'student@example.test',
      modality: 'Boxe',
      format: 'Individual',
      plan_id: id,
      preferred_schedule: 'Segunda 18h',
      goal: 'Aprender',
      consent: true,
    };
    assert.equal(
      (await handleAPI(request('/api/inquiries', 'POST', { ...lead, consent: false }))).status,
      400,
    );
    assert.equal(
      (await handleAPI(request('/api/inquiries', 'POST', { ...lead, modality: 'MMA' }))).status,
      400,
    );
    const submitted = await handleAPI(request('/api/inquiries', 'POST', lead));
    assert.equal(submitted.status, 201);
    const guestCookie = submitted.headers.get('set-cookie')!;
    assert.equal(
      (await handleAPI(request('/api/admin/inquiries', 'GET', undefined, guestCookie))).status,
      403,
    );
    const leads = await (
      await handleAPI(request('/api/admin/inquiries', 'GET', undefined, cookie))
    ).json();
    assert.equal(leads.length, 1);
    assert.equal(leads[0].plan_title, plan.title);
    await handleAPI(
      request('/api/admin/inquiries', 'PATCH', { id: leads[0].id, status: 'Em contato' }, cookie),
    );
    assert.equal(
      (await (await handleAPI(request('/api/admin/inquiries', 'GET', undefined, cookie))).json())[0]
        .status,
      'Em contato',
    );
    await handleAPI(request('/api/admin/plans', 'POST', { ...plan, id, active: false }, cookie));
    assert.equal((await (await handleAPI(request('/api/catalog'))).json()).plans.length, 0);
    assert.equal(
      (await handleAPI(request('/api/inquiries', 'POST', lead, guestCookie))).status,
      400,
    );
    assert.equal(
      youtubeURL('https://youtu.be/abcdefghijk'),
      'https://www.youtube.com/watch?v=abcdefghijk',
    );
    assert.throws(() => youtubeURL('https://youtube.com.evil.test/watch?v=abcdefghijk'));
    await handleAPI(
      request(
        '/api/admin/videos',
        'POST',
        { fight_id: 'alex-2025', url: 'https://youtu.be/abcdefghijk' },
        cookie,
      ),
    );
    catalog = await (await handleAPI(request('/api/catalog'))).json();
    assert.equal(catalog.videos.length, 1);
    await handleAPI(
      request('/api/admin/videos', 'POST', { fight_id: 'alex-2025', url: '' }, cookie),
    );
    assert.equal((await (await handleAPI(request('/api/catalog'))).json()).videos.length, 0);
    const logout = await handleAPI(request('/api/admin-login', 'DELETE', undefined, cookie));
    assert(logout.headers.get('set-cookie')?.includes('Max-Age=0'));
    assert.equal(fights.filter((f) => f.win).length, 5);
    assert.equal(fights.filter((f) => !f.win).length, 4);
  },
);
