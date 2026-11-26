import { createAccountService } from './account-service';
import { accountRepository } from './account-repository';
import { sendVerificationEmail } from './verification-email';

export const accounts = createAccountService(accountRepository, sendVerificationEmail);
