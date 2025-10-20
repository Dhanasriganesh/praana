import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { createResponse } from '../utils/response.util';

/**
 * Validation Middleware
 * Checks for validation errors from express-validator
 */
const validate = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(err => ({
      field: (err as any).path || (err as any).param,
      message: err.msg
    }));

    res.status(400).json(
      createResponse(false, 'Validation failed', null, formattedErrors)
    );
    return;
  }
  
  next();
};

export default validate;








