import { Response, NextFunction } from 'express';
import reminderService from '../services/reminder.service';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * Reminder Controller
 * Handles reminder requests
 */

class ReminderController {
  async createReminder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const reminder = await reminderService.createReminder(userId, req.body);
      res.status(201).json(createResponse(true, 'Reminder created successfully', reminder));
    } catch (error) {
      next(error);
    }
  }

  async getUserReminders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const reminders = await reminderService.getUserReminders(userId);
      res.status(200).json(createResponse(true, 'Reminders retrieved successfully', reminders));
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

      const dashboard = await reminderService.getDashboardData(userId);
      res.status(200).json(createResponse(true, 'Dashboard data retrieved successfully', dashboard));
    } catch (error) {
      next(error);
    }
  }

  async updateReminder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const reminder = await reminderService.updateReminder(id, req.body);
      res.status(200).json(createResponse(true, 'Reminder updated successfully', reminder));
    } catch (error) {
      next(error);
    }
  }

  async deleteReminder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await reminderService.deleteReminder(id);
      res.status(200).json(createResponse(true, 'Reminder deleted successfully', null));
    } catch (error) {
      next(error);
    }
  }

  async markAsCompleted(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { id } = req.params;
      const result = await reminderService.markAsCompleted(id, userId, req.body);
      res.status(200).json(createResponse(true, 'Reminder marked as completed', result));
    } catch (error) {
      next(error);
    }
  }

  async markAsSkipped(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { id } = req.params;
      const result = await reminderService.markAsSkipped(id, userId, req.body);
      res.status(200).json(createResponse(true, 'Reminder marked as skipped', result));
    } catch (error) {
      next(error);
    }
  }

  async getReminderStats(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const days = req.query.days ? parseInt(req.query.days as string) : 7;
      const stats = await reminderService.getReminderStats(userId, days);
      res.status(200).json(createResponse(true, 'Reminder stats retrieved successfully', stats));
    } catch (error) {
      next(error);
    }
  }
}

export default new ReminderController();








