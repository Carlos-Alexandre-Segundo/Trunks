import { verificationEmailHTML } from './verification-email-template.ts';

export class VerificationEmailError extends Error {
  readonly status = 503;
}

export function verificationConfiguration() {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim();
  if (!key || !from)
    throw new VerificationEmailError(
      'Falha no envio: configure RESEND_API_KEY e RESEND_FROM no servidor.',
    );
  const match = from.match(/^(?:[^<>\r\n]+\s*<([^<>\s]+)>|([^<>\s]+))$/);
  const address = match?.[1] || match?.[2] || '';
  if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(address))
    throw new VerificationEmailError(
      'Falha no envio: RESEND_FROM precisa conter um e-mail válido de um domínio verificado no Resend.',
    );
  return { key, from };
}

export async function sendVerificationEmail(email: string, code: string) {
  const { key, from } = verificationConfiguration();
  let response: Response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Seu código de verificação — CT Trunks',
        html: verificationEmailHTML(code),
        text: `Seu código de verificação é: ${code}\n\nEle é válido por 10 minutos e pode ser usado uma única vez. Não compartilhe este código.\n\nSe você não solicitou este acesso, ignore esta mensagem.`,
      }),
    });
  } catch {
    throw new VerificationEmailError(
      'Falha no envio: não foi possível conectar ao serviço de e-mail. Tente novamente após 30 segundos.',
    );
  }
  if (response.ok) return;
  const data = (await response.json().catch(() => ({}))) as { name?: string; message?: string };
  const message = typeof data.message === 'string' ? data.message : '';
  if (/only send testing emails/i.test(message))
    throw new VerificationEmailError(
      'Falha no envio: o remetente de testes do Resend só envia para o e-mail da própria conta. Configure um domínio verificado para enviar aos alunos.',
    );
  if (/domain.*not verified|verify.*domain/i.test(message))
    throw new VerificationEmailError(
      'Falha no envio: o domínio do remetente não está verificado no Resend.',
    );
  if (response.status === 401 || /api key.*invalid|api key.*not active/i.test(message))
    throw new VerificationEmailError(
      'Falha no envio: a chave do Resend foi recusada. Confira a configuração no servidor.',
    );
  if (response.status === 429 || /quota|limit/i.test(message))
    throw new VerificationEmailError(
      'Falha no envio: o serviço de e-mail atingiu um limite de envios. Tente novamente mais tarde.',
    );
  throw new VerificationEmailError(
    'Falha no envio: o Resend recusou a mensagem. Confira o remetente, o domínio e as permissões da chave.',
  );
}
