/** The shop owner signed in to the admin. There is one admin account, configured through the environment. */
export type AdminUser = { id: string; username: string };

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AdminUser;
    refreshTokens: false;
  }
}
