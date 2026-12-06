import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'crypto';
import { Request } from 'express';

/** Protects write routes: the request must send header `x-admin-key: <ADMIN_PASSWORD>`. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const expected = this.config.get<string>('ADMIN_PASSWORD');
    if (!expected) throw new UnauthorizedException('ADMIN_PASSWORD is not set on the server');
    const given = ctx.switchToHttp().getRequest<Request>().header('x-admin-key') ?? '';
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Wrong admin password');
    }
    return true;
  }
}
