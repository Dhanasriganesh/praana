import { Request, Response, NextFunction } from 'express';
import config from '../config';
import { createResponse } from '../utils/response.util';

/**
 * Global Error Handler Middleware
 * Catches all errors and returns formatted response
 */
export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction): void => {
  if (config.env === 'development') {
    console.error('Error:', err);
  }

  // Default error status and message
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error';
  }

  if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized access';
  }

  if (err.code === '23505') { // PostgreSQL unique violation
    statusCode = 409;
    message = 'Resource already exists';
  }

  // Prepare error response
  const response = createResponse(
    false,
    message,
    null,
    config.env === 'development' ? err.stack : undefined
  );

  res.status(statusCode).json(response);
};

/**
 * 404 Not Found Handler
 */
export const notFound = (req: Request, res: Response): void => {
  res.status(404).json(
    createResponse(false, `Route ${req.originalUrl} not found`, null)
  );
};

