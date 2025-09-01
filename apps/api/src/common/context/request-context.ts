import { Inject, Injectable, Optional, Scope } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import { Request } from "express";

@Injectable({ scope: Scope.REQUEST })
export class RequestContext {
  constructor(@Optional() @Inject(REQUEST) private readonly req?: Request) {}

  /** Идентификатор пользователя из JWT (req.user), либо null для публичных запросов */
  get userId(): string | null {
    const u = (this.req as any)?.user as { userId?: string } | undefined;
    return u?.userId ?? null;
  }

  /** Необязательная причина изменения (можно передать заголовком x-reason) */
  get reason(): string | null {
    const h = (this.req as any)?.headers?.["x-reason"];
    if (!h) return null;
    if (Array.isArray(h)) return String(h[0]).slice(0, 256);
    return String(h).slice(0, 256);
  }

  /** Трассировка: полезно добавлять в логи и ответы об ошибках */
  get requestId(): string | null {
    return (this.req as any)?.requestId ?? null;
  }
}
