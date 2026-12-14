import { Module } from '@nestjs/common';
import { AdminCredentialsService } from './admin-credentials.service.js';
import { AdminJwtProvider } from './admin-jwt.provider.js';
import { AuthController } from './auth.controller.js';

/** Admin sign-in. `AuthenticationModule` (configured in AppModule) guards every route that is not `@Public()`. */
@Module({
  controllers: [AuthController],
  providers: [AdminCredentialsService, AdminJwtProvider],
})
export class AuthModule {}
