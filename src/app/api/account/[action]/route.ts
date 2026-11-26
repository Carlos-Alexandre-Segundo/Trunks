import { accounts } from '@/server/accounts';
import { CODE_RESEND_SECONDS } from '@/lib/verification';
import { verificationConfiguration } from '@/server/verification-email';
import { sessionCookie } from '@/server/auth';
import {
  accountCookie,
  accountCookieName,
  setupCookieName,
  cookieValue,
} from '@/server/account-security';
import { allowedRegistrationOrigin } from '@/server/registration';

export const runtime = 'nodejs';
// shortcut: proteção adicional por processo; substituir por limite compartilhado antes de escalar réplicas.
let windowStart = 0;
let requests = 0;
export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const json = (value: unknown, status = 200, retryAfter?: number) =>
    Response.json(value, {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
      },
    });
  try {
    if (!allowedRegistrationOrigin(request)) return json({ error: 'Origem não autorizada.' }, 403);
    const { action } = await context.params;
    if (action === 'logout') {
      const response = json({ ok: true });
      response.headers.append('Set-Cookie', accountCookie(accountCookieName, '', request));
      response.headers.append('Set-Cookie', accountCookie(setupCookieName, '', request));
      response.headers.append('Set-Cookie', sessionCookie('', request));
      return response;
    }
    if (Date.now() - windowStart > 60000) {
      windowStart = Date.now();
      requests = 0;
    }
    if (++requests > 20) return json({ error: 'Muitas tentativas. Aguarde um minuto.' }, 429);
    if (!request.headers.get('content-type')?.includes('application/json'))
      return json({ error: 'Envie JSON.' }, 415);
    const raw = await request.text();
    if (raw.length > 12000) return json({ error: 'Dados muito extensos.' }, 413);
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return json({ error: 'Dados inválidos.' }, 400);
    }
    if (!data || typeof data !== 'object' || Array.isArray(data))
      return json({ error: 'Dados inválidos.' }, 400);
    if (action === 'send-code') {
      verificationConfiguration();
      await accounts.sendCode(data.email);
      return json({
        sent: true,
        retryAfter: CODE_RESEND_SECONDS,
        message:
          'Se houver um cadastro pendente, o código será enviado para esse e-mail. Um novo envio pode ser solicitado após 30 segundos.',
      });
    }
    if (action === 'verify') {
      const token = await accounts.verify(data.email, data.code);
      const response = json({ verified: true });
      response.headers.append('Set-Cookie', accountCookie(setupCookieName, token, request));
      return response;
    }
    if (action === 'password' || action === 'login') {
      const result =
        action === 'password'
          ? await accounts.complete(
              cookieValue(request, setupCookieName),
              data.password,
              data.confirmation,
            )
          : await accounts.login(data.email, data.password);
      const response = json({ redirect: result.redirect });
      response.headers.append(
        'Set-Cookie',
        accountCookie(accountCookieName, result.token, request),
      );
      response.headers.append('Set-Cookie', accountCookie(setupCookieName, '', request));
      return response;
    }
    return json({ error: 'Recurso não encontrado.' }, 404);
  } catch (error) {
    const failure = error as Error & { status?: number; retryAfter?: number };
    return json(
      {
        retryAfter: failure.retryAfter,
        error: failure.status
          ? failure.message
          : 'Não foi possível concluir. Tente novamente mais tarde.',
      },
      failure.status || 503,
      failure.retryAfter,
    );
  }
}
