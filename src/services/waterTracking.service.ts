import waterTrackingModel from '../models/waterTracking.model';

/**
 * Water Tracking Service
 * Handles water tracking business logic
 */

class WaterTrackingService {
  async setGoal(userId: string, goalData: any): Promise<any> {
    const validation = waterTrackingModel.validateGoalData(goalData);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    return await waterTrackingModel.setGoal(userId, goalData);
  }

  async logIntake(intakeData: any): Promise<any> {
    const validation = waterTrackingModel.validateIntakeData(intakeData);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    return await waterTrackingModel.logIntake(intakeData);
  }

  async getDashboardData(userId: string, date: string): Promise<any> {
    return await waterTrackingModel.getDashboardData(userId, date);
  }

  async getDailyProgress(userId: string, date: string): Promise<any> {
    return await waterTrackingModel.getDailyProgress(userId, date);
  }

  async getIntakeLogs(userId: string, date?: string): Promise<any> {
    return await waterTrackingModel.getIntakeLogs(userId, date || null);
  }
}

export default new WaterTrackingService();








