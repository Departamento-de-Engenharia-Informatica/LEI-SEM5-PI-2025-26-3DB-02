/**
 * Basic health check endpoint for the OEM service.
 * Used for system health monitoring, load balancer heartbeats, and basic connectivity tests.
 */
import { Router, Request, Response } from 'express';

/**
 * Configures the health check route.
 * * @param app - The Express Router instance to attach the route to.
 */
export default function healthRoute(app: Router): void {
    /**
     * GET /health
     * Returns the current operational status of the service.
     * * @response 200 - Returns a JSON object indicating the service is healthy.
     */
    app.get('/health', (_req: Request, res: Response) => {
        res.status(200).json({ status: 'ok' });
    });
}