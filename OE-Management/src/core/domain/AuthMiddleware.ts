import { Container } from 'typedi';
import { Request, Response, NextFunction } from 'express';

/**
 * Authentication Middleware
 * * Intercepts incoming requests to verify user identity based on the 'authorization' header.
 * In this development version, it validates the email format and assigns a default
 * 'LogisticsOperator' role to the request object.
 */
export default async (req: Request, res: Response, next: NextFunction) => {
    // Extract the identifier (email) from the authorization header
    const email = req.headers['authorization'];

    // 1. Check if the header is present
    if (!email) {
        return res.status(401).json({
            title: "Unauthorized",
            detail: "Authentication required."
        });
    }

    try {
        /**
         * Rapid Development / Trust-based Auth
         * Validates basic email structure and attaches user data to the request.
         */
        if (email.includes('@')) {
            // Attach user info to the request for use in controllers and services
            (req as any).currentUser = {
                email: email,
                role: 'LogisticsOperator'
            };
            return next();
        }

        // 2. Return Forbidden if the identifier format is invalid
        return res.status(403).json({
            title: "Forbidden",
            detail: "Invalid user identifier provided."
        });

    } catch (e) {
        // Pass unexpected errors to the global error handler
        return next(e);
    }
};