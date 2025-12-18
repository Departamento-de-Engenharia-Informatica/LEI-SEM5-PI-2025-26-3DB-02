/**
 * Middlewares da API.
 * Exporta helpers reutilizáveis para rotas.
 */

import { isCelebrateError } from 'celebrate';
import { Request, Response, NextFunction } from 'express';

export function celebrateErrorHandler(err: any, _req: Request, res: Response, next: NextFunction): void {
    if (!isCelebrateError(err)) {
        next(err);
        return;
    }

    const details: string[] = [];
    for (const [, segmentError] of err.details) {
        details.push(...segmentError.details.map(d => d.message));
    }

    res.status(400).json({ error: 'Validação falhou', details });
}