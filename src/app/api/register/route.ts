import { accounts } from '@/server/accounts';
import { verificationConfiguration } from '@/server/verification-email';
import { registrationHandler } from '@/server/registration';

export const runtime = 'nodejs';
export const POST = registrationHandler((student) => {
  verificationConfiguration();
  return accounts.register(student);
});
