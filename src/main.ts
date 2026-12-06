import 'reflect-metadata';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';

const INDEX = join(process.cwd(), 'public', 'index.html');

/** Full site address for link previews: SITE_URL if set, else the address the visitor used. */
function siteUrl(req: Request): string {
  const fixed = process.env.SITE_URL?.trim().replace(/\/+$/, '');
  if (fixed) return fixed;
  const host = req.get('host') ?? '';
  // only a plain host name may go into the page
  return /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? `${req.protocol}://${host}` : '';
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1); // https behind the host's proxy (Render, Railway, …)
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // The home page carries absolute links for Facebook/LinkedIn/WhatsApp previews
  app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || (req.path !== '/' && req.path !== '/index.html')) return next();
    try {
      const html = await readFile(INDEX, 'utf8');
      res.type('html').send(html.split('%SITE_URL%').join(siteUrl(req)));
    } catch (err) {
      next(err);
    }
  });

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);
  console.log(`Portfolio running → http://localhost:${port}  (admin: /admin.html)`);
}
bootstrap();
