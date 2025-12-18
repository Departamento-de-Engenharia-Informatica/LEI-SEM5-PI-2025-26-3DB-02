// Handler global de erros, para respostas consistentes e log centralizado.
import { Request, Response, NextFunction } from 'express';
import Logger from '../../loaders/logger';

export function errorHandler(
    err: any,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    
    const status =
        typeof err?.status === 'number'
            ? err.status
            : typeof err?.statusCode === 'number'
                ? err.statusCode
                : 500;

    const message =
        typeof err?.message === 'string' && err.message.trim().length > 0
            ? err.message
            : 'Internal Server Error';

    Logger.error(`Erro em ${req.method} ${req.path}: ${message}`, {
        status,
        stack: err?.stack,
    });

    res.status(status).json({ error: message });
}
