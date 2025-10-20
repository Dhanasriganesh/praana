import supplementTrackingModel from '../models/supplementTracking.model';

/**
 * Supplement Tracking Service
 * Handles supplement tracking business logic
 */

class SupplementTrackingService {
  async createSupplement(userId: string, supplementData: any): Promise<any> {
    const validation = supplementTrackingModel.validateSupplementData(supplementData);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    return await supplementTrackingModel.createSupplement({ ...supplementData, user_id: userId });
  }

  async getUserSupplements(userId: string, activeOnly: boolean = true): Promise<any> {
    return await supplementTrackingModel.getUserSupplements(userId, activeOnly);
  }

  async updateSupplement(supplementId: string, userId: string, updateData: any): Promise<any> {
    return await supplementTrackingModel.updateSupplement(supplementId, userId, updateData);
  }

  async deleteSupplement(supplementId: string, userId: string): Promise<boolean> {
    return await supplementTrackingModel.deleteSupplement(supplementId, userId);
  }

  async logIntake(intakeData: any): Promise<any> {
    return await supplementTrackingModel.logIntake(intakeData);
  }

  async getTodayIntakeSummary(userId: string, date?: string): Promise<any> {
    return await supplementTrackingModel.getTodayIntakeSummary(userId, date || null);
  }

  async getSupplementStats(userId: string, days: number = 30): Promise<any> {
    return await supplementTrackingModel.getSupplementStats(userId, days);
  }
}

export default new SupplementTrackingService();








