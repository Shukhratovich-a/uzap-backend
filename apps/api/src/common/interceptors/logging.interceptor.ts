import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable, tap } from "rxjs";
import { RequestContext } from "../context/request-context";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly ctx?: RequestContext) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const start = Date.now();
    const id = (req as any).requestId || null;
    const route = `${req.method} ${req.originalUrl || req.url}`;
    const uid = (req as any)?.user?.userId ?? null;

    return next.handle().pipe(
      tap(() => {
        const ms = Date.now() - start;
        console.log(`[${id}] ${route} ${ms}ms${uid ? ` uid=${uid}` : ""}`);
      })
    );
  }
}
