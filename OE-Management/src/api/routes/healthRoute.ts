// Endpoint básico de health check do OEM. Útil para testes e monitorização.
import { Router } from 'express';

export default function healthRoute(app: Router): void {
    app.get('/health', (_req, res) => {
        res.status(200).json({ status: 'ok' });
    });
}
