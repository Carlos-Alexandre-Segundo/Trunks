import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export function authSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('SESSION_SECRET não configurado.');
  return value;
}
export function fingerprint(value: string) {
  return createHash('sha256').update(value).digest('hex');
}
export function codeDigest(email: string, code: string) {
  return createHmac('sha256', authSecret())
    .update(`verification:${email}:${code}`)
    .digest('hex')
    .slice(0, 6);
}
export function equal(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function accountToken(
  id: number,
  password: string,
  purpose: 'setup' | 'session',
  now = Date.now(),
) {
  const payload = Buffer.from(
    JSON.stringify({
      id,
      purpose,
      version: fingerprint(password),
      exp: now + (purpose === 'setup' ? 10 * 60000 : 8 * 3600000),
    }),
  ).toString('base64url');
  return `${payload}.${createHmac('sha256', authSecret()).update(payload).digest('base64url')}`;
}
export function readAccountToken(
  token: string | undefined,
  purpose: 'setup' | 'session',
  now = Date.now(),
): { id: number; version: string } | null {
  if (!token || token.length > 2000) return null;
  try {
    const parts = token.split('.');
    if (
      parts.length !== 2 ||
      !equal(createHmac('sha256', authSecret()).update(parts[0]).digest('base64url'), parts[1])
    )
      return null;
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    return Number.isSafeInteger(data.id) &&
      data.id > 0 &&
      data.purpose === purpose &&
      typeof data.exp === 'number' &&
      data.exp > now &&
      typeof data.version === 'string' &&
      /^[a-f0-9]{64}$/.test(data.version)
      ? { id: data.id, version: data.version }
      : null;
  } catch {
    return null;
  }
}
export const accountCookieName = 'trunks-account';
export const setupCookieName = 'trunks-setup';
export function cookieValue(request: Request, name: string) {
  return request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(name + '='))
    ?.slice(name.length + 1);
}
export function accountCookie(name: string, value: string, request: Request) {
  const secure =
    process.env.NODE_ENV === 'production' || new URL(request.url).protocol === 'https:';
  return `${name}=${value}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${value ? (name === setupCookieName ? 600 : 28800) : 0}${secure ? '; Secure' : ''}`;
}
function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}
export async function hashAccountPassword(password: string) {
  const salt = randomBytes(16).toString('base64url');
  return `scrypt$32768$${salt}$${(await derive(password, salt)).toString('base64url')}`;
}
export async function verifyAccountPassword(password: string, stored: string) {
  const [algorithm, cost, salt, key, ...extra] = stored.split('$');
  if (
    algorithm !== 'scrypt' ||
    cost !== '32768' ||
    !/^[\w-]{22}$/.test(salt || '') ||
    !/^[\w-]{86}$/.test(key || '') ||
    extra.length
  )
    return false;
  return equal((await derive(password, salt)).toString('base64url'), key);
}
export function validateNewPassword(value: unknown, confirmation: unknown): string {
  if (
    typeof value !== 'string' ||
    value.length < 10 ||
    value.length > 128 ||
    value.trim().length < 10
  )
    throw Object.assign(new Error('Use uma senha de 10 a 128 caracteres.'), { status: 400 });
  if (value !== confirmation)
    throw Object.assign(new Error('As senhas não coincidem.'), { status: 400 });
  return value;
}
