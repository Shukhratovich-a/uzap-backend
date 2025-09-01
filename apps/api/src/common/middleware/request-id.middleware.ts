import { Injectable, NestMiddleware } from "@nestjs/common";
import { v4 as uuid } from "uuid";
import { Request, Response, NextFunction } from "express";

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const headerId = req.header("x-request-id");
    (req as any).requestId = headerId || uuid();
    next();
  }
}
