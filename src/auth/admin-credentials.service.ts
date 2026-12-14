import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHasher } from '@nestjs/authentication';
import type { Env } from '../config/env.schema.js';
import type { AdminUser } from './admin-user.js';

/** Checks the admin's username and password against ADMIN_USERNAME and ADMIN_PASSWORD_HASH. */
@Injectable()
export class AdminCredentialsService {
  private readonly admin: AdminUser;
  private readonly passwordHash: string;

  constructor(
    config: ConfigService<Env, true>,
    private readonly passwordHasher: PasswordHasher,
  ) {
    const username = config.get('ADMIN_USERNAME', { infer: true });
    this.admin = { id: username, username };
    this.passwordHash = config.get('ADMIN_PASSWORD_HASH', { infer: true });
  }

  /** The admin, or null when the username or the password is wrong. */
  async verify(username: string, password: string): Promise<AdminUser | null> {
    const isKnownUser = username === this.admin.username;
    // An unknown username still checks a dummy hash, so the response time reveals nothing.
    const isValid = await this.passwordHasher.verify(
      password,
      isKnownUser ? this.passwordHash : undefined,
    );
    return isValid && isKnownUser ? this.admin : null;
  }

  /** Loads the admin for a verified token. A token for a renamed account stops working. */
  findById(id: string): AdminUser | null {
    return id === this.admin.id ? this.admin : null;
  }
}
