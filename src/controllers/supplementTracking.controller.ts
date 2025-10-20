import { Response, NextFunction } from 'express';
import supplementTrackingService from '../services/supplementTracking.service';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * Supplement Tracking Controller
 * Handles supplement tracking requests
 */

class SupplementTrackingController {
  async createSupplement(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const supplement = await supplementTrackingService.createSupplement(userId, req.body);
      res.status(201).json(createResponse(true, 'Supplement created successfully', supplement));
    } catch (error) {
      next(error);
    }
  }

  async getUserSupplements(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const activeOnly = req.query.activeOnly !== 'false';
      const supplements = await supplementTrackingService.getUserSupplements(userId, activeOnly);
      res.status(200).json(createResponse(true, 'Supplements retrieved successfully', supplements));
    } catch (error) {
      next(error);
    }
  }

  async updateSupplement(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { id } = req.params;
      const supplement = await supplementTrackingService.updateSupplement(id, userId, req.body);
      res.status(200).json(createResponse(true, 'Supplement updated successfully', supplement));
    } catch (error) {
      next(error);
    }
  }

  async deleteSupplement(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { id } = req.params;
      await supplementTrackingService.deleteSupplement(id, userId);
      res.status(200).json(createResponse(true, 'Supplement deleted successfully', null));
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

      const intake = await supplementTrackingService.logIntake({ ...req.body, user_id: userId });
      res.status(201).json(createResponse(true, 'Supplement intake logged successfully', intake));
    } catch (error) {
      next(error);
    }
  }

  async getTodayIntakeSummary(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const date = req.query.date as string | undefined;
      const summary = await supplementTrackingService.getTodayIntakeSummary(userId, date);
      res.status(200).json(createResponse(true, 'Today intake summary retrieved successfully', summary));
    } catch (error) {
      next(error);
    }
  }

  async getSupplementStats(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const days = req.query.days ? parseInt(req.query.days as string) : 30;
      const stats = await supplementTrackingService.getSupplementStats(userId, days);
      res.status(200).json(createResponse(true, 'Supplement stats retrieved successfully', stats));
    } catch (error) {
      next(error);
    }
  }
}

export default new SupplementTrackingController();








