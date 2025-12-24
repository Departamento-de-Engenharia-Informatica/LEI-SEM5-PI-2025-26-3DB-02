/**
 * Configures Swagger UI and generates OpenAPI specification from JSDoc annotations.
 */
import { Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import config from '../config';

export default function swaggerLoader({ app }: { app: Application }): void {
    const options: swaggerJsdoc.Options = {
        definition: {
            openapi: '3.0.0',
            info: {
                title: 'APBA OEM API',
                version: '1.0.0',
                description: 'Operations & Execution Management (OEM) API Documentation',
            },
            servers: [
                {
                    url: `http://localhost:${config.port}${config.api.prefix}`,
                    description: 'Development Server'
                },
            ],
            components: {
                securitySchemes: {
                    "Development - Login": {
                        type: 'apiKey',
                        in: 'header',
                        name: 'Authorization',
                        description: 'Enter the LogisticsOperator email directly for simulated authentication.'
                    }
                }
            },
            security: [{ "Development - Login": [] }]
        },
        // Path to the API docs (routes and controllers)
        apis: ['src/api/routes/*.ts', 'src/controllers/*.ts'],
    };

    const specs = swaggerJsdoc(options);

    // Serve Swagger documentation at the specified endpoint
    app.use('/api/oem/docs', swaggerUi.serve, swaggerUi.setup(specs));
}