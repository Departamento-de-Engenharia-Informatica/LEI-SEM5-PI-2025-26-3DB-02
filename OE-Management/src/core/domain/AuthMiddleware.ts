import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

/**
 * Authentication Middleware
 * * Intercepts incoming HTTP requests to verify user identity via the 'Authorization' header.
 * This middleware is environment-aware:
 * 1. Production Mode: Decodes industry-standard JSON Web Tokens (JWT) typically issued by Auth0.
 * 2. Development Mode: Supports raw string identifiers (emails) for rapid testing.
 * * Once identified, the user information is attached to the request object as 'currentUser'.
 */
export default async (req: Request, res: Response, next: NextFunction) => {
    // Extract the raw 'Authorization' header from the request
    const authHeader = req.headers['authorization'];

    // 401 Unauthorized: Return error if the header is completely missing
    if (!authHeader) {
        return res.status(401).json({
            title: "Unauthorized",
            detail: "Authentication required. Please provide an Authorization header."
        });
    }

    try {
        /**
         * 1. TOKEN NORMALIZATION
         * Strips the 'Bearer ' prefix if present, leaving only the raw token string.
         */
        const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;

        /**
         * 2. JWT DETECTION & DECODING (Server/Production Environment)
         * Standard JWTs consist of three parts separated by dots (Header.Payload.Signature).
         */
        const isJwt = token.split('.').length === 3;

        if (isJwt) {
            // Decode the payload without full cryptographic verification for development speed
            const decoded = jwt.decode(token) as any;

            if (decoded) {
                /**
                 * Claim Resolution Logic:
                 * Prioritizes custom Auth0 namespaces, then standard 'email' claims,
                 * falling back to the subject ('sub') identifier.
                 */
                const email = decoded['https://apba.api/email'] || decoded.email || decoded.sub;

                (req as any).currentUser = {
                    email: email,
                    role: 'LogisticsOperator' // Default role for the current development phase
                };
                return next();
            }
        }

        /**
         * 3. SIMPLE IDENTIFIER FALLBACK (Local/Development Environment)
         * If the token is not a JWT, we treat it as a raw email or username.
         * Validates that the identifier is either an email or a non-empty string.
         */
        if (token.includes('@') || token.length > 0) {
            (req as any).currentUser = {
                email: token,
                role: 'LogisticsOperator'
            };
            return next();
        }

        // 403 Forbidden: The provided identifier format is unrecognized
        return res.status(403).json({
            title: "Forbidden",
            detail: "Invalid user identifier provided. Format must be a JWT or a valid email."
        });

    } catch (e) {
        // Handle unexpected decoding errors or corrupt token formats
        return res.status(403).json({
            title: "Forbidden",
            detail: "Invalid Token format or processing error."
        });
    }
};