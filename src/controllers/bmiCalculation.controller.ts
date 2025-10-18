import { Response, NextFunction } from 'express';
import bmiCalculationService from '../services/bmiCalculation.service';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * BMI Calculation Controller
 * Handles BMI calculation requests
 */

class BMICalculationController {
  async calculateBMI(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const inputData = bmiCalculationService.parseInputData(req.body);
      const result = await bmiCalculationService.calculateBMI(userId, inputData);
      
      res.status(200).json(createResponse(true, result.message, result.data));
    } catch (error) {
      next(error);
    }
  }

  async getBMIHistory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const result = await bmiCalculationService.getBMIHistory(userId, limit);
      
      res.status(200).json(createResponse(true, result.message, result.data));
    } catch (error) {
      next(error);
    }
  }

  async getLatestBMI(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const result = await bmiCalculationService.getLatestBMI(userId);
      res.status(200).json(createResponse(true, result.message, result.data));
    } catch (error) {
      next(error);
    }
  }

  async getBMIStats(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const result = await bmiCalculationService.getBMIStats(userId);
      res.status(200).json(createResponse(true, result.message, result.data));
    } catch (error) {
      next(error);
    }
  }

  async getBMICategories(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = bmiCalculationService.getBMICategories();
      res.status(200).json(createResponse(true, result.message, result.data));
    } catch (error) {
      next(error);
    }
  }
}

export default new BMICalculationController();

