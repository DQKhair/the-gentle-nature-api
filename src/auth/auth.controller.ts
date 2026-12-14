import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { AdminCredentialsService } from './admin-credentials.service.js';
import type { AdminUser } from './admin-user.js';
import { signInSchema, type SignInDto } from './auth.schemas.js';

/** Few attempts per minute per client, so the password cannot be guessed by brute force. */
const SIGN_IN_LIMIT = { default: { limit: 5, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: AdminCredentialsService,
    private readonly tokens: TokenService,
  ) {}

  /** Signs the admin in. Returns `{ accessToken, expiresIn }`; the client signs in again when it expires. */
  @Public()
  @Post('token')
  @HttpCode(200)
  @Throttle(SIGN_IN_LIMIT)
  async issue(@Body({ schema: signInSchema }) body: SignInDto) {
    const admin = await this.credentials.verify(body.username, body.password);
    if (!admin)
      throw new UnauthorizedException('Sai tên đăng nhập hoặc mật khẩu');
    return this.tokens.issue(admin.id, { method: 'password' });
  }

  /** The signed-in admin, so a client can check that its token is still valid. */
  @Get('me')
  me(@CurrentUser() admin: AdminUser) {
    return { admin: { username: admin.username } };
  }
}
