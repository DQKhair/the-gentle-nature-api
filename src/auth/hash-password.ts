import { createInterface } from 'node:readline/promises';
import { PasswordHasher } from '@nestjs/authentication';

/**
 * Prints the value for ADMIN_PASSWORD_HASH: `npm run build && npm run hash-password`.
 * The password is read from the terminal (or a pipe), so it never appears in the shell history.
 */
const MIN_PASSWORD_LENGTH = 12;

const prompt = createInterface({
  input: process.stdin,
  output: process.stderr,
});
const password = await prompt.question('Admin password: ');
prompt.close();

if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  process.exit(1);
}

console.log(await new PasswordHasher().hash(password));
