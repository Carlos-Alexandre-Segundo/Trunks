import { cookies } from 'next/headers';
import { accounts } from './accounts';
import { accountCookieName } from './account-security';

export async function currentAccount() {
  return accounts.session((await cookies()).get(accountCookieName)?.value);
}
