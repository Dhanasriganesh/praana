import jwt from 'jsonwebtoken';
import { Response, NextFunction } from 'express';
import config from '../config';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * Authentication Middleware
 * Verifies JWT token and attaches user info to request
 */
export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json(
        createResponse(false, 'Access denied. No token provided.', null)
      );
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, config.jwt.secret) as any;
    
    // Attach user info to request
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role || 'user'
    };

    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      res.status(401).json(
        createResponse(false, 'Token expired. Please login again.', null)
      );
      return;
    }
    
    if (error.name === 'JsonWebTokenError') {
      res.status(401).json(
        createResponse(false, 'Invalid token.', null)
      );
      return;
    }

    res.status(500).json(
      createResponse(false, 'Authentication failed.', null)
    );
  }
};

/**
 * Optional Authentication Middleware
 * Attaches user info if token exists, but doesn't require it
 */
export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, config.jwt.secret) as any;
      
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role || 'user'
      };
    }
    
    next();
  } catch (_error) {
    next();
  }
};

