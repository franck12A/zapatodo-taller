import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import type { JwtPayload } from '../jwt-payload';

interface AuthenticatedRequest {
  headers: { authorization?: string | string[] };
  user?: JwtPayload;
}

/**
 * Guard global: toda ruta exige `Authorization: Bearer <token>` salvo las
 * marcadas con @Public() (hoy solo POST /auth/login).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const rawHeader = Array.isArray(header) ? (header[0] ?? '') : (header ?? '');
    const [scheme, token] = rawHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException(
        'Falta el token Bearer en el header Authorization.',
      );
    }

    try {
      request.user = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Token inválido o expirado.');
    }

    return true;
  }
}
