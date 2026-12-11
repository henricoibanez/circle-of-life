import { Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { Public } from '../common/decorators';
import type { Env } from '../config/env';
import { isGoogleConfigured } from './google.strategy';
import { isMicrosoftConfigured } from './microsoft';
import { SessionService } from './session.service';

/**
 * Rotas gerais do login. Entrar é só pelo Google ou pela Microsoft: o login com e-mail e senha,
 * o cadastro com senha e o "Esqueci minha senha" acabaram (decisão do dono de 10/12/2026).
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly session: SessionService,
  ) {}

  /** Quais formas de entrar estão disponíveis (para a tela de login). */
  @Public()
  @Get('providers')
  providers() {
    return {
      google: isGoogleConfigured(this.config),
      microsoft: isMicrosoftConfigured(this.config),
      dev: this.config.get('NODE_ENV') === 'development',
      convite: this.config.get('SIGNUP_MODE') === 'invite',
    };
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    this.session.end(res);
  }
}
