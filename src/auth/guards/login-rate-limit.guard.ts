import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface Bucket {
  count: number;
  resetAt: number;
}

interface RateLimitedRequest {
  ip?: string;
}

/** Techo de memorias de rate limit antes de purgar las ventanas ya vencidas. */
const MAX_BUCKETS = 10_000;

/**
 * Límite de intentos de login por IP para frenar fuerza bruta.
 *
 * Se implementa acá y no con @nestjs/throttler porque los límites de esa
 * librería se declaran con decoradores que se evalúan al importar el módulo,
 * antes de que ConfigModule cargue el .env: la configuración por entorno no
 * se aplicaría. Acá se lee ConfigService en cada request, y al ser una guard
 * con estado propio se puede aislar en los e2e creando una app nueva.
 */
@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const limit = Number(
      this.configService.get<number>('LOGIN_THROTTLE_LIMIT', 5),
    );
    const ttlMs = Number(
      this.configService.get<number>('LOGIN_THROTTLE_TTL_MS', 60_000),
    );

    const request = context.switchToHttp().getRequest<RateLimitedRequest>();
    const key = request.ip ?? 'sin-ip';
    const now = Date.now();

    if (this.buckets.size > MAX_BUCKETS) {
      this.pruneExpired(now);
    }

    const bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + ttlMs });
      return true;
    }

    bucket.count += 1;

    if (bucket.count > limit) {
      const retryAfterSeconds = Math.ceil((bucket.resetAt - now) / 1000);

      throw new HttpException(
        `Demasiados intentos de login. Probá de nuevo en ${retryAfterSeconds} s.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private pruneExpired(now: number): void {
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
