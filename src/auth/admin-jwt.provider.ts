import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { AdminCredentialsService } from './admin-credentials.service.js';
import type { AdminUser } from './admin-user.js';

/** Accepts `Authorization: Bearer <token>` with a token from POST /auth/token. */
@Injectable()
export class AdminJwtProvider extends JwtBearerProvider<AdminUser> {
  constructor(
    private readonly credentials: AdminCredentialsService,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'admin' });
    registry.registerProvider(this);
  }

  protected validate({ sub }: JwtClaims): AdminUser | null {
    return sub ? this.credentials.findById(sub) : null;
  }
}
