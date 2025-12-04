// Handler global de erros, para respostas consistentes e log centralizado.
import { Request, Response, NextFunction } from 'express';
import Logger from '../loaders/logger';

export function errorHandler(
    err: any,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    const status = err.status || 500;
    const message = err.message || 'Internal Server Error';

    Logger.error(`Error on ${req.method} ${req.path}: ${message}`, {
        status,
        stack: err.stack,
    });

    res.status(status).json({ error: message });
}
