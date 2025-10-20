import { Response, NextFunction } from 'express';
import onboardingService from '../services/onboarding.service';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * Onboarding Controller
 * Handles onboarding flow requests
 */

class OnboardingController {
  async getProgress(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const progress = await onboardingService.getProgress(userId);
      res.status(200).json(createResponse(true, 'Progress retrieved successfully', progress));
    } catch (error) {
      next(error);
    }
  }

  async submitStep(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      const { step } = req.params;
      const stepData = req.body;

      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const progress = await onboardingService.submitStep(userId, parseInt(step), stepData);
      res.status(200).json(createResponse(true, 'Step submitted successfully', progress));
    } catch (error) {
      next(error);
    }
  }

  async getOnboardingData(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const data = await onboardingService.getOnboardingData(userId);
      res.status(200).json(createResponse(true, 'Onboarding data retrieved successfully', data));
    } catch (error) {
      next(error);
    }
  }

  async resetOnboarding(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const result = await onboardingService.resetOnboarding(userId);
      res.status(200).json(createResponse(true, result.message, null));
    } catch (error) {
      next(error);
    }
  }
}

export default new OnboardingController();








