import { Response, NextFunction } from 'express';
import waterTrackingService from '../services/waterTracking.service';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * Water Tracking Controller
 * Handles water tracking requests
 */

class WaterTrackingController {
  async setGoal(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const goal = await waterTrackingService.setGoal(userId, req.body);
      res.status(200).json(createResponse(true, 'Water goal set successfully', goal));
    } catch (error) {
      next(error);
    }
  }

  async logIntake(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const intake = await waterTrackingService.logIntake({ ...req.body, user_id: userId });
      res.status(201).json(createResponse(true, 'Water intake logged successfully', intake));
    } catch (error) {
      next(error);
    }
  }

  async getDashboard(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
      const dashboard = await waterTrackingService.getDashboardData(userId, date);
      res.status(200).json(createResponse(true, 'Dashboard data retrieved successfully', dashboard));
    } catch (error) {
      next(error);
    }
  }

  async getDailyProgress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
      const progress = await waterTrackingService.getDailyProgress(userId, date);
      res.status(200).json(createResponse(true, 'Daily progress retrieved successfully', progress));
    } catch (error) {
      next(error);
    }
  }

  async getIntakeLogs(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const date = req.query.date as string | undefined;
      const logs = await waterTrackingService.getIntakeLogs(userId, date);
      res.status(200).json(createResponse(true, 'Intake logs retrieved successfully', logs));
    } catch (error) {
      next(error);
    }
  }
}

export default new WaterTrackingController();








