// Config central do serviço OEM. Inclui porta, prefixo API, MongoDB e endpoints do Planning.

export default {
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 4000,
    
    api: {
        prefix: '/api/oem',
    },
    
    db: {
        // BD *só* para o OEM
        mongoUri: process.env.MONGO_URI ?? 'mongodb://localhost:27017/oem',
    },
    
    planning: {
        baseUrl: process.env.PLANNING_BASE_URL ?? 'https://localhost:7124',
        scheduleRoute: '/api/planning/schedule',
        // mapeamento de algoritmos para endpoints do Planning
        endpoints: {
            optimal: '/daily',
            heuristic: '/dailyHeuristics'
            // !!! no futuro é para adicionar genetic e auto (quando USs de IARTI, sprint C, estiverem feitas)
            // ex:
            // genetic: '/dailyGenetic',
            // auto: '/dailyAutoSelect',
        } as Record<string, string>,
    },

    auth: {
        devHeaderAuth: process.env.DEV_HEADER_AUTH === 'true'
        /*
        // Estes valores alinham com o environment.ts do frontend (Auth0)
        jwksUri:
            process.env.IAM_JWKS_URI ||
            'https://dev-vsqhvvmk7orgormc.us.auth0.com/.well-known/jwks.json',
        issuer:
            process.env.IAM_ISSUER ||
            'https://dev-vsqhvvmk7orgormc.us.auth0.com/',
        audience: process.env.IAM_AUDIENCE || 'https://apba.api',
         */
    },
    
    controllers: {
        complementaryTask: {
            name: "complementaryTaskController"
        },
        complementaryTaskCategory: {
            name: "complementaryTaskCategoryController"
        }
    },

    services: {
        complementaryTask: {
            name: "complementaryTaskService"
        },
        complementaryTaskCategory: {
            name: "complementaryTaskCategoryService"
        }
    },

    repos: {
        complementaryTask: {
            name: "complementaryTaskRepo"
        },
        complementaryTaskCategory: {
            name: "complementaryTaskCategoryRepo"
        }
    }
};
