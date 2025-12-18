// Configura Swagger UI e gera spec OpenAPI a partir de anotações JSDoc.

import { Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import config from '../config';

export default function swaggerLoader({ app }: { app: Application }): void {
    const options: swaggerJsdoc.Options = {
        definition: {
            openapi: '3.0.0',
            info: {
                title: 'OEM API',
                version: '1.0.0',
                description: 'Operations & Execution Management (OEM) API',
            },
            servers: [
                {
                    url: `http://localhost:${config.port}${config.api.prefix}`,
                },
            ],
        },
        apis: ['src/api/routes/*.ts', 'src/controllers/*.ts'],
    };

    const specs = swaggerJsdoc(options);
    
    app.use('/api/oem/docs', swaggerUi.serve, swaggerUi.setup(specs));
}
