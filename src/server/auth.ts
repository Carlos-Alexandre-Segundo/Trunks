import { createHmac, createHash, timingSafeEqual, randomUUID } from 'node:crypto';
export interface Session {
  user: string;
  admin: boolean;
  exp: number;
}
const cookieName = 'trunks-session';
function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32)
    throw new Error('Configure SESSION_SECRET com pelo menos 32 caracteres no arquivo .env.local.');
  return value;
}
function sign(value: string) {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}
export function sessionToken(admin: boolean): string {
  const payload = Buffer.from(
    JSON.stringify({ user: randomUUID(), admin, exp: Date.now() + (admin ? 8 : 24) * 3600000 }),
  ).toString('base64url');
  return payload + '.' + sign(payload);
}
export function readSession(request: Request): Session | null {
  const token = request.headers
    .get('cookie')
    ?.split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  if (!token) return null;
  try {
    const [payload, signature] = token.split('.');
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature || '');
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Partial<Session>;
    return typeof session.user === 'string' &&
      typeof session.admin === 'boolean' &&
      typeof session.exp === 'number' &&
      session.exp > Date.now()
      ? (session as Session)
      : null;
  } catch {
    return null;
  }
}
export function sessionCookie(token: string, request: Request): string {
  return `${cookieName}=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${token ? 86400 : 0}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
export function passwordMatches(value: unknown): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || expected.length < 16)
    throw new Error('Configure ADMIN_PASSWORD com pelo menos 16 caracteres no arquivo .env.local.');
  if (typeof value !== 'string' || value.length > 200) return false;
  return timingSafeEqual(
    createHash('sha256').update(value).digest(),
    createHash('sha256').update(expected).digest(),
  );
}
