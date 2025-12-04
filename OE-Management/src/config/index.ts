// Config base do serviço OEM (porta, prefixo API, BD própria e IAM/Auth0).
export default {
    port: process.env.OEM_PORT || 4000,
    api: {
        prefix: '/api/oem',
    },
    db: {
        // BD *só* para o OEM
        uri: process.env.OEM_MONGO_URI || 'mongodb://localhost:27017/oem',
    },
    auth: {
        // Estes valores alinham com o environment.ts do frontend (Auth0)
        jwksUri:
            process.env.IAM_JWKS_URI ||
            'https://dev-vsqhvvmk7orgormc.us.auth0.com/.well-known/jwks.json',
        issuer:
            process.env.IAM_ISSUER ||
            'https://dev-vsqhvvmk7orgormc.us.auth0.com/',
        audience: process.env.IAM_AUDIENCE || 'https://apba.api',
    },
};
