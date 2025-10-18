import reminderModel from '../models/reminder.model';

/**
 * Reminder Service
 * Handles reminder business logic
 */

class ReminderService {
  async createReminder(userId: string, reminderData: any): Promise<any> {
    const validation = reminderModel.validateReminderData(reminderData);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    return await reminderModel.create({ ...reminderData, user_id: userId });
  }

  async getUserReminders(userId: string): Promise<any> {
    return await reminderModel.findByUserId(userId);
  }

  async getDashboardData(userId: string): Promise<any> {
    return await reminderModel.getDashboardData(userId);
  }

  async updateReminder(reminderId: string, updateData: any): Promise<any> {
    return await reminderModel.update(reminderId, updateData);
  }

  async deleteReminder(reminderId: string): Promise<boolean> {
    return await reminderModel.delete(reminderId);
  }

  async getRemindersByStatus(userId: string, status: string, date?: string): Promise<any> {
    return await reminderModel.getRemindersByStatus(userId, status, date || null);
  }

  async markAsCompleted(reminderId: string, userId: string, completionData: any = {}): Promise<any> {
    return await reminderModel.markAsCompleted(reminderId, userId, completionData);
  }

  async markAsSkipped(reminderId: string, userId: string, skipData: any = {}): Promise<any> {
    return await reminderModel.markAsSkipped(reminderId, userId, skipData);
  }

  async getReminderStats(userId: string, days: number = 7): Promise<any> {
    return await reminderModel.getReminderStats(userId, days);
  }
}

export default new ReminderService();

