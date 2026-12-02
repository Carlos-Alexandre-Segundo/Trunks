import { fights } from '../lib/fights.ts';
import { DB } from './database.ts';
import { readSession, passwordMatches, sessionToken, sessionCookie } from './auth.ts';
import type { Plan } from '../lib/types.ts';
import { randomUUID } from 'node:crypto';

const modalities = ['Boxe', 'Muay thai', 'MMA'];
const formats = ['Individual', 'Em grupo'];
const billings = ['Por aula', 'Mensal', 'Por pacote'];
const statuses = ['Novo', 'Em contato', 'Concluído'];
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
function fail(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status });
}
function text(value: unknown, max: number, required = true): string {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim()))
    fail('Preencha os campos corretamente.');
  return value.trim();
}
function choice(value: unknown, options: readonly string[]): string {
  if (typeof value !== 'string' || !options.includes(value)) fail('Opção inválida.');
  return value;
}
export function validatePlan(p: Record<string, unknown>) {
  const price = p.price_cents;
  if (
    price !== null &&
    (typeof price !== 'number' || !Number.isSafeInteger(price) || price < 0 || price > 100000000)
  )
    fail('Valor inválido.');
  if (typeof p.active !== 'boolean') fail('Status inválido.');
  return {
    modality: choice(p.modality, modalities),
    format: choice(p.format, formats),
    title: text(p.title, 80),
    schedule: text(p.schedule, 300),
    frequency: text(p.frequency, 100),
    price_cents: price,
    billing: choice(p.billing, billings),
    location: text(p.location, 200),
    active: p.active ? 1 : 0,
  };
}
export function youtubeURL(value: unknown) {
  if (typeof value !== 'string') fail('Informe um link válido do YouTube.');
  let u;
  try {
    u = new URL(value);
  } catch {
    fail('Informe um link válido do YouTube.');
  }
  if (u.protocol !== 'https:') fail('Use um link HTTPS do YouTube.');
  let id;
  if (
    ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(u.hostname) &&
    u.pathname === '/watch'
  )
    id = u.searchParams.get('v');
  if (u.hostname === 'youtu.be') id = u.pathname.slice(1);
  if (!id || !/^[-\w]{11}$/.test(id)) fail('Use o link direto do vídeo no YouTube.');
  return 'https://www.youtube.com/watch?v=' + id;
}
export function isAdmin(req: Request) {
  return readSession(req)?.admin === true;
}
async function body(req: Request): Promise<Record<string, unknown>> {
  if (!req.headers.get('content-type')?.includes('application/json')) fail('Envie JSON.', 415);
  const raw = await req.text();
  if (raw.length > 12000) fail('Dados muito extensos.', 413);
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || Array.isArray(value) || typeof value !== 'object') fail('Dados inválidos.');
    return value as Record<string, unknown>;
  } catch {
    fail('Dados inválidos.');
  }
}
export async function handleAPI(req: Request) {
  const url = new URL(req.url),
    path = url.pathname,
    method = req.method;
  try {
    let session = readSession(req);
    const admin = isAdmin(req);
    let user = session?.user;
    if (path === '/api/session' && method === 'GET') return json({ admin, signedIn: !!user });

    if (!['GET', 'HEAD'].includes(method)) {
      const origin = req.headers.get('origin');
      let sameOrigin = false;
      try {
        const parsed = new URL(origin || '');
        sameOrigin =
          parsed.host === (req.headers.get('host') || url.host) && parsed.protocol === url.protocol;
      } catch {}
      if (!sameOrigin) fail('Origem não autorizada.', 403);
    }
    if (path === '/api/admin-login') {
      if (method === 'DELETE') {
        const response = json({ ok: true });
        response.headers.set('Set-Cookie', sessionCookie('', req));
        return response;
      }
      if (method === 'POST') {
        const since = new Date(Date.now() - 15 * 60000).toISOString();
        const attempts = await DB.prepare(
          'SELECT COUNT(*) AS count FROM dbo.site_login_attempts WHERE created_at>?',
        )
          .bind(since)
          .first();
        if (Number(attempts?.count) >= 10) fail('Muitas tentativas. Aguarde 15 minutos.', 429);
        const b = await body(req);
        if (!passwordMatches(b.password)) {
          await DB.prepare('INSERT INTO dbo.site_login_attempts(id,created_at) VALUES(?,?)')
            .bind(randomUUID(), new Date().toISOString())
            .run();
          fail('Senha incorreta.', 401);
        }
        await DB.prepare('DELETE FROM dbo.site_login_attempts WHERE created_at<?')
          .bind(since)
          .run();
        const response = json({ ok: true });
        response.headers.set('Set-Cookie', sessionCookie(sessionToken(true), req));
        return response;
      }
    }
    if (path.startsWith('/api/admin/') && !admin)
      fail('Acesso restrito ao responsável pelo site.', 403);
    if (path === '/api/catalog' && method === 'GET') {
      const plans = await DB.prepare(
        'SELECT * FROM dbo.site_plans WHERE active = 1 ORDER BY modality, title',
      ).all();
      const videos = await DB.prepare('SELECT * FROM dbo.site_fight_videos').all();
      return json({ plans: plans.results, videos: videos.results });
    }
    if (path === '/api/inquiries' && method === 'POST') {
      const b = await body(req);
      let guestToken: string | undefined;
      if (!user) {
        guestToken = sessionToken(false);
        session = readSession(
          new Request(req.url, { headers: { cookie: sessionCookie(guestToken, req) } }),
        );
        user = session!.user;
      }
      if (b.consent !== true) fail('Confirme o uso dos dados para contato.');
      const name = text(b.name, 100),
        contact = text(b.contact, 150);
      if (!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || /^\+?[\d\s().-]{10,25}$/.test(contact)))
        fail('Informe telefone com DDD ou e-mail válido.');
      const modality = choice(b.modality, modalities),
        format = choice(b.format, formats),
        schedule = text(b.preferred_schedule, 300),
        goal = text(b.goal, 500, false);
      let plan: Pick<Plan, 'id' | 'title' | 'modality' | 'format'> | null = null;
      if (b.plan_id) {
        plan = await DB.prepare(
          'SELECT id,title,modality,format FROM dbo.site_plans WHERE id=? AND active=1',
        )
          .bind(text(b.plan_id, 50))
          .first<Pick<Plan, 'id' | 'title' | 'modality' | 'format'>>();
        if (!plan || plan.modality !== modality || plan.format !== format)
          fail('O plano mudou. Atualize as opções e tente novamente.');
      }
      const recent = await DB.prepare(
        'SELECT COUNT(*) AS count FROM dbo.site_inquiries WHERE user_id=? AND created_at>?',
      )
        .bind(user, new Date(Date.now() - 3600000).toISOString())
        .first();
      if (Number(recent?.count) >= 5)
        fail('Você já enviou várias solicitações. Tente novamente mais tarde.', 429);
      const id = crypto.randomUUID();
      await DB.prepare(
        'INSERT INTO dbo.site_inquiries (id,name,contact,modality,format,plan_id,plan_title,preferred_schedule,goal,created_at,user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      )
        .bind(
          id,
          name,
          contact,
          modality,
          format,
          plan?.id || null,
          plan?.title || 'Consulta de opções',
          schedule,
          goal,
          new Date().toISOString(),
          user,
        )
        .run();
      const response = json({ ok: true, id }, 201);
      if (guestToken) response.headers.set('Set-Cookie', sessionCookie(guestToken, req));
      return response;
    }
    if (path === '/api/admin/plans' && method === 'GET')
      return json(
        (await DB.prepare('SELECT * FROM dbo.site_plans ORDER BY modality,title').all()).results,
      );
    if (path === '/api/admin/plans' && method === 'POST') {
      const b = await body(req),
        p = validatePlan(b),
        id = b.id ? text(b.id, 50) : crypto.randomUUID();
      await DB.prepare(
        'MERGE dbo.site_plans WITH (HOLDLOCK) AS target USING (VALUES (?,?,?,?,?,?,?,?,?,?)) AS source (id,modality,format,title,schedule,frequency,price_cents,billing,location,active) ON target.id=source.id WHEN MATCHED THEN UPDATE SET modality=source.modality,format=source.format,title=source.title,schedule=source.schedule,frequency=source.frequency,price_cents=source.price_cents,billing=source.billing,location=source.location,active=source.active WHEN NOT MATCHED THEN INSERT (id,modality,format,title,schedule,frequency,price_cents,billing,location,active) VALUES (source.id,source.modality,source.format,source.title,source.schedule,source.frequency,source.price_cents,source.billing,source.location,source.active);',
      )
        .bind(
          id,
          p.modality,
          p.format,
          p.title,
          p.schedule,
          p.frequency,
          p.price_cents,
          p.billing,
          p.location,
          p.active,
        )
        .run();
      return json({ ok: true, id });
    }
    if (path === '/api/admin/inquiries' && method === 'GET')
      return json(
        (
          await DB.prepare(
            'SELECT TOP (200) id,name,contact,modality,format,plan_title,preferred_schedule,goal,created_at,status FROM dbo.site_inquiries ORDER BY created_at DESC',
          ).all()
        ).results,
      );
    if (path === '/api/admin/inquiries' && method === 'PATCH') {
      const b = await body(req);
      await DB.prepare('UPDATE dbo.site_inquiries SET status=? WHERE id=?')
        .bind(choice(b.status, statuses), text(b.id, 50))
        .run();
      return json({ ok: true });
    }
    if (path === '/api/admin/videos' && method === 'POST') {
      const b = await body(req);
      if (!fights.some((f) => f.id === b.fight_id)) fail('Luta inválida.');
      if (b.url === '')
        await DB.prepare('DELETE FROM dbo.site_fight_videos WHERE fight_id=?')
          .bind(text(b.fight_id, 50))
          .run();
      else
        await DB.prepare(
          'MERGE dbo.site_fight_videos WITH (HOLDLOCK) AS target USING (VALUES (?,?)) AS source (fight_id,url) ON target.fight_id=source.fight_id WHEN MATCHED THEN UPDATE SET url=source.url WHEN NOT MATCHED THEN INSERT (fight_id,url) VALUES (source.fight_id,source.url);',
        )
          .bind(text(b.fight_id, 50), youtubeURL(b.url))
          .run();
      return json({ ok: true });
    }
    return json({ error: 'Recurso não encontrado.' }, 404);
  } catch (e) {
    const error = e as Error & { status?: number };
    return json(
      {
        error: error.status
          ? error.message
          : 'Não foi possível concluir. Verifique a configuração do servidor.',
      },
      error.status || 500,
    );
  }
}
