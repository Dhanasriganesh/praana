import { Response, NextFunction } from 'express';
import foodLoggingService from '../services/foodLogging.service';
import { createResponse } from '../utils/response.util';
import { AuthRequest } from '../types';

/**
 * Food Logging Controller
 * Handles comprehensive food logging functionality with multiple input methods
 */

class FoodLoggingController {
  /**
   * Log food using multiple input methods
   * POST /api/v1/food/log
   */
  async logFood(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { method, mealType, data, quantity, servingSize } = req.body;

      // Validate required fields
      if (!method || !mealType || !data) {
        res.status(400).json(
          createResponse(false, 'Method, mealType, and data are required', null)
        );
        return;
      }

      // Validate method
      const validMethods = ['text', 'camera', 'barcode', 'voice'];
      if (!validMethods.includes(method)) {
        res.status(400).json(
          createResponse(false, 'Invalid method. Must be text, camera, barcode, or voice', null)
        );
        return;
      }

      // Validate meal type
      const validMealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
      if (!validMealTypes.includes(mealType)) {
        res.status(400).json(
          createResponse(false, 'Invalid meal type. Must be breakfast, lunch, dinner, or snack', null)
        );
        return;
      }

      const result = await foodLoggingService.logFood(userId, {
        method,
        mealType,
        data,
        quantity,
        servingSize
      });

      res.status(201).json(
        createResponse(true, result.message, {
          foodLog: result.foodLog,
          nutritionSummary: result.nutritionSummary
        })
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search for food items
   * GET /api/v1/food/search?q=query
   */
  async searchFood(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { q: query, limit } = req.query;

      if (!query || typeof query !== 'string') {
        res.status(400).json(
          createResponse(false, 'Search query is required', null)
        );
        return;
      }

      const foodItems = await foodLoggingService.searchFood({
        query: query.trim(),
        limit: limit ? parseInt(limit as string) : 10
      });

      res.status(200).json(
        createResponse(true, 'Food search completed', { foodItems })
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get food log for a specific date
   * GET /api/v1/food/log?date=YYYY-MM-DD
   */
  async getFoodLog(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { date } = req.query;
      const targetDate = date ? date as string : new Date().toISOString().split('T')[0];

      const foodLog = await foodLoggingService.getFoodLog(userId, targetDate);

      res.status(200).json(
        createResponse(true, 'Food log retrieved successfully', foodLog)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get nutritional dashboard
   * GET /api/v1/food/dashboard?date=YYYY-MM-DD
   */
  async getNutritionalDashboard(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { date } = req.query;
      const targetDate = date ? date as string : new Date().toISOString().split('T')[0];

      const dashboard = await foodLoggingService.getNutritionalDashboard(userId, targetDate);

      res.status(200).json(
        createResponse(true, 'Nutritional dashboard retrieved successfully', dashboard)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete a food log entry
   * DELETE /api/v1/food/log/:logId
   */
  async deleteFoodLog(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { logId } = req.params;

      if (!logId) {
        res.status(400).json(
          createResponse(false, 'Log ID is required', null)
        );
        return;
      }

      const result = await foodLoggingService.deleteFoodLog(userId, logId);

      res.status(200).json(
        createResponse(true, result.message, null)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update a food log entry
   * PUT /api/v1/food/log/:logId
   */
  async updateFoodLog(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { logId } = req.params;
      const updateData = req.body;

      if (!logId) {
        res.status(400).json(
          createResponse(false, 'Log ID is required', null)
        );
        return;
      }

      const updatedLog = await foodLoggingService.updateFoodLog(userId, logId, updateData);

      res.status(200).json(
        createResponse(true, 'Food log updated successfully', updatedLog)
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get popular food items
   * GET /api/v1/food/popular
   */
  async getPopularFoods(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      const { limit } = req.query;
      const foodItems = await foodLoggingService.getPopularFoods(
        limit ? parseInt(limit as string) : 20
      );

      res.status(200).json(
        createResponse(true, 'Popular foods retrieved successfully', { foodItems })
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Legacy scan food endpoint (for backward compatibility)
   * POST /api/v1/food/scan
   */
  async scanFood(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json(createResponse(false, 'Unauthorized', null));
        return;
      }

      // Redirect to new log food endpoint with camera method
      res.status(200).json(
        createResponse(true, 'Please use POST /api/v1/food/log with method: "camera"', {
          redirect: '/api/v1/food/log',
          method: 'camera'
        })
      );
    } catch (error) {
      next(error);
    }
  }
}

export default new FoodScanningController();







