// Integração com Auth0 (o mesmo IAM usado nos sprints anteriores):
//  - Valida JWT via JWKS do domínio Auth0
//  - Verifica issuer, audience e algoritmo
//  - Suporta RBAC lendo roles/permissões do payload
import { Request, Response, NextFunction } from 'express';
import { expressjwt } from 'express-jwt';
import jwksRsa from 'jwks-rsa';
import config from '../../config';

export interface AuthUser {
    sub: string;
    roles?: string[];
    permissions?: string[];
    [key: string]: any;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

// Autenticação: valida o token emitido pelo Auth0 com base nos valores do config.
export const authenticateJWT = expressjwt({
    secret: jwksRsa.expressJwtSecret({
        jwksUri: config.auth.jwksUri,
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
    }) as any,
    audience: config.auth.audience,
    issuer: config.auth.issuer,
    algorithms: ['RS256'],
    requestProperty: 'user',
}) as (req: Request, res: Response, next: NextFunction) => void;

// Função auxiliar para extrair "roles" / "permissions" do token Auth0.
// Aqui podes adaptar depois se souberes o claim exato.
function extractRolesFromToken(payload: any): string[] {
    // 1) Se usarem RBAC de API, Auth0 costuma pôr permissões em "permissions"
    if (Array.isArray(payload.permissions)) {
        return payload.permissions;
    }

    // 2) Custom claim namespaced (exemplo que muitas equipas usam)
    //    Verifica se tens algo como "https://apba.api/roles" no token
    const customRolesClaim = payload['https://apba.api/roles'];
    if (Array.isArray(customRolesClaim)) {
        return customRolesClaim;
    }

    // 3) Fallbacks genéricos, caso tenham outro esquema
    if (Array.isArray(payload.roles)) {
        return payload.roles;
    }

    return [];
}

// Autorização RBAC simples, com base numa lista de "roles"/permissões permitidas.
export function authorizeRole(...allowedRoles: string[]) {
    return (req: Request, res: Response, next: NextFunction): void => {
        const payload: any = req.user || {};
        const roles = extractRolesFromToken(payload);

        const isAllowed = roles.some(r => allowedRoles.includes(r));

        if (!isAllowed) {
            res.status(403).json({ error: 'Forbidden' });
            return;
        }

        next();
    };
}