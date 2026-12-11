import { Module } from '@nestjs/common';
import { ConditionalModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import type { Env } from '../config/env';
import { AuthController } from './auth.controller';
import { SessionGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { RateLimitService } from './rate-limit.service';
import { GoogleAuthController, GoogleUnavailableController } from './google.controller';
import { GoogleAuthGuard } from './google-auth.guard';
import { GoogleStrategy } from './google.strategy';
import { JwtStrategy } from './jwt.strategy';
import { LoginLogService } from './login-log.service';
import { MicrosoftAuthController, MicrosoftClient } from './microsoft';
import { SessionService } from './session.service';

const googleOn = (env: NodeJS.ProcessEnv) => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

/** Núcleo da sessão: cookie, JWT e a guarda global que exige login. */
@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({ secret: config.get('JWT_SECRET') }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, LoginLogService, RateLimitService, SessionService, JwtStrategy, { provide: APP_GUARD, useClass: SessionGuard }],
  exports: [AuthService, LoginLogService, SessionService, RateLimitService],
})
export class SessionModule {}

@Module({
  imports: [SessionModule],
  controllers: [GoogleAuthController],
  providers: [GoogleStrategy, GoogleAuthGuard],
})
export class GoogleLoginModule {}

/** Login com Microsoft: sempre registrado; sem credenciais, as rotas voltam ao login com um aviso. */
@Module({
  imports: [SessionModule],
  controllers: [MicrosoftAuthController],
  providers: [MicrosoftClient],
})
export class MicrosoftLoginModule {}

@Module({ controllers: [GoogleUnavailableController] })
export class GoogleUnavailableModule {}

/** Login completo: sessão + Microsoft + Google (ou o aviso de Google indisponível). */
@Module({
  imports: [
    SessionModule,
    MicrosoftLoginModule,
    ConditionalModule.registerWhen(GoogleLoginModule, googleOn, { debug: false }),
    ConditionalModule.registerWhen(GoogleUnavailableModule, env => !googleOn(env), { debug: false }),
  ],
  exports: [SessionModule],
})
export class AuthModule {}
