export const CODE_RESEND_SECONDS = 30;

export function codeResendRemaining(sentAt: number, now = Date.now()): number {
  return Math.max(0, Math.ceil((sentAt + CODE_RESEND_SECONDS * 1000 - now) / 1000));
}
