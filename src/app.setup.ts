import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { parseTrustProxy } from './config/trust-proxy';

/**
 * Configuración HTTP compartida por main.ts y los tests e2e, para que ambos
 * corran con exactamente las mismas pipes y el mismo trust proxy.
 */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const configService = app.get(ConfigService);
  const trustProxy = parseTrustProxy(
    configService.get<string>('TRUST_PROXY', '0'),
  );

  if (trustProxy !== false) {
    // Express: habilita req.ip real detrás de un proxy inverso.
    app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
  }
}
