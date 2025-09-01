import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import { Request, Response } from "express";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const base: any = {
      timestamp: new Date().toISOString(),
      path: req.originalUrl || req.url,
      method: req.method,
      requestId: (req as any).requestId || null,
    };

    let message = "Internal server error";
    let details: any;

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === "string") {
        message = response;
      } else if (typeof response === "object" && response) {
        const r: any = response;
        message = r.message || r.error || message;
        if (Array.isArray(r.message)) {
          details = r.message;
          message = "Validation failed";
        }
      }
    }

    res.status(status).json({ ...base, statusCode: status, message, ...(details ? { details } : {}) });
  }
}
