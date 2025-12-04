// Endpoint básico de health check do OEM. Útil para testes e monitorização.
import { Router } from 'express';

const route = Router();

export default function healthRoute(app: Router): void {
    app.use('/health', route);

    /**
     * @openapi
     * /health:
     *   get:
     *     tags:
     *       - Health
     *     summary: OEM health check
     *     responses:
     *       200:
     *         description: OEM service is up.
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 status:
     *                   type: string
     *                 service:
     *                   type: string
     *                 time:
     *                   type: string
     *                   format: date-time
     */
    route.get('/', (_req, res) => {
        res.json({
            status: 'ok',
            service: 'OEM',
            time: new Date().toISOString(),
        });
    });
}
