import { supabaseAdmin } from '../config/database';
import { Reminder } from '../types';

/**
 * Reminder Model
 * Handles reminder data operations for wellness tracking
 */

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

class ReminderModel {
  private tableName = 'reminders';
  private categories = [
    'breakfast',
    'morning_snacks', 
    'lunch',
    'evening_snacks',
    'dinner',
    'water',
    'supplement'
  ];

  /**
   * Create a new reminder
   * @param reminderData - Reminder data
   * @returns Created reminder
   */
  async create(reminderData: Partial<Reminder>): Promise<Reminder> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([reminderData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create reminder: ${error.message}`);
    }

    return data as Reminder;
  }

  /**
   * Update an existing reminder
   * @param reminderId - Reminder ID
   * @param updateData - Data to update
   * @returns Updated reminder
   */
  async update(reminderId: string, updateData: Partial<Reminder>): Promise<Reminder> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', reminderId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update reminder: ${error.message}`);
    }

    return data as Reminder;
  }

  /**
   * Get all reminders for a user
   * @param userId - User ID
   * @returns Array of user reminders
   */
  async findByUserId(userId: string): Promise<Reminder[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .order('reminder_time', { ascending: true });

    if (error) {
      throw new Error(`Failed to get user reminders: ${error.message}`);
    }

    return (data || []) as Reminder[];
  }

  /**
   * Get reminders for a specific category and user
   * @param userId - User ID
   * @param category - Reminder category
   * @returns Reminder data or null
   */
  async findByUserAndCategory(userId: string, category: string): Promise<Reminder | null> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .eq('category', category)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get reminder: ${error.message}`);
    }

    return data as Reminder | null;
  }

  /**
   * Delete a reminder
   * @param reminderId - Reminder ID
   * @returns Success status
   */
  async delete(reminderId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from(this.tableName)
      .delete()
      .eq('id', reminderId);

    if (error) {
      throw new Error(`Failed to delete reminder: ${error.message}`);
    }

    return true;
  }

  /**
   * Toggle reminder active status
   * @param reminderId - Reminder ID
   * @param isActive - Active status
   * @returns Updated reminder
   */
  async toggleActive(reminderId: string, isActive: boolean): Promise<Reminder> {
    return this.update(reminderId, { is_active: isActive });
  }

  /**
   * Get user's reminder dashboard data
   * @param userId - User ID
   * @returns Dashboard data with all categories
   */
  async getDashboardData(userId: string): Promise<any> {
    const userReminders = await this.findByUserId(userId);
    
    // Create a map of existing reminders by category
    const reminderMap: { [key: string]: any } = {};
    userReminders.forEach((reminder: any) => {
      reminderMap[reminder.category] = reminder;
    });

    // Create dashboard data for all categories
    const dashboardData = this.categories.map(category => {
      const reminder = reminderMap[category];
      
      if (reminder && reminder.is_active) {
        return {
          category,
          categoryName: this.formatCategoryName(category),
          isActive: true,
          reminderTime: reminder.reminder_time,
          repeatDays: reminder.repeat_days || [],
          isRecurring: reminder.is_recurring || false,
          recurrenceInterval: reminder.recurrence_interval || null,
          reminderId: reminder.id,
          displayText: this.formatReminderText(reminder)
        };
      } else {
        return {
          category,
          categoryName: this.formatCategoryName(category),
          isActive: false,
          reminderTime: null,
          repeatDays: [],
          isRecurring: false,
          recurrenceInterval: null,
          reminderId: null,
          displayText: 'Set a reminder'
        };
      }
    });

    return {
      reminders: dashboardData,
      totalActive: dashboardData.filter(r => r.isActive).length,
      totalCategories: this.categories.length
    };
  }

  /**
   * Format reminder text for display
   * @param reminder - Reminder data
   * @returns Formatted text
   */
  formatReminderText(reminder: any): string {
    const time = this.formatTime(reminder.reminder_time);
    const categoryName = this.formatCategoryName(reminder.category);
    
    if (reminder.is_recurring && reminder.recurrence_interval) {
      return `${categoryName} at ${time} (every ${reminder.recurrence_interval} min)`;
    }
    
    return `${categoryName} at ${time}`;
  }

  /**
   * Format time for display
   * @param timeString - Time string (HH:MM:SS)
   * @returns Formatted time
   */
  formatTime(timeString: string): string {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const minute = parseInt(minutes);
    
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    const displayMinute = minute.toString().padStart(2, '0');
    
    return `${displayHour}:${displayMinute} ${period}`;
  }

  /**
   * Format category name for display
   * @param category - Category key
   * @returns Formatted category name
   */
  formatCategoryName(category: string): string {
    const categoryNames: { [key: string]: string } = {
      breakfast: 'Breakfast',
      morning_snacks: 'Morning snacks',
      lunch: 'Lunch',
      evening_snacks: 'Evening snacks',
      dinner: 'Dinner',
      water: 'Water',
      supplement: 'Supplement'
    };
    
    return categoryNames[category] || category;
  }

  /**
   * Validate reminder data
   * @param reminderData - Reminder data to validate
   * @returns Validation result
   */
  validateReminderData(reminderData: any): ValidationResult {
    const errors: string[] = [];

    // Validate category
    if (!reminderData.category || !this.categories.includes(reminderData.category)) {
      errors.push('Invalid category');
    }

    // Validate reminder time
    if (!reminderData.reminder_time) {
      errors.push('Reminder time is required');
    }

    // Validate repeat days (if provided)
    if (reminderData.repeat_days) {
      if (!Array.isArray(reminderData.repeat_days)) {
        errors.push('Repeat days must be an array');
      } else {
        const invalidDays = reminderData.repeat_days.filter((day: any) => 
          typeof day !== 'number' || day < 0 || day > 6
        );
        if (invalidDays.length > 0) {
          errors.push('Invalid repeat days (must be 0-6)');
        }
      }
    }

    // Validate recurrence interval (if recurring)
    if (reminderData.is_recurring && reminderData.recurrence_interval) {
      if (typeof reminderData.recurrence_interval !== 'number' || reminderData.recurrence_interval < 1) {
        errors.push('Recurrence interval must be a positive number');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get reminder categories
   * @returns Array of available categories
   */
  getCategories(): { key: string; name: string }[] {
    return this.categories.map(category => ({
      key: category,
      name: this.formatCategoryName(category)
    }));
  }

  /**
   * Get reminders by status (active, missed, completed, skipped)
   * @param userId - User ID
   * @param status - Reminder status
   * @param date - Date filter (YYYY-MM-DD)
   * @returns Filtered reminders
   */
  async getRemindersByStatus(userId: string, status: string = 'active', date: string | null = null): Promise<any[]> {
    let query = supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .eq('status', status)
      .order('scheduled_time', { ascending: true });

    if (date) {
      query = query.eq('scheduled_date', date);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get reminders by status: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get previous reminders (completed/skipped) grouped by date
   * @param userId - User ID
   * @param days - Number of days to look back
   * @returns Grouped reminders by date
   */
  async getPreviousReminders(userId: string, days: number = 7): Promise<{ [key: string]: any[] }> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .in('status', ['completed', 'skipped'])
      .gte('scheduled_date', startDate.toISOString().split('T')[0])
      .lte('scheduled_date', endDate.toISOString().split('T')[0])
      .order('scheduled_date', { ascending: false })
      .order('scheduled_time', { ascending: true });

    if (error) {
      throw new Error(`Failed to get previous reminders: ${error.message}`);
    }

    // Group reminders by date
    const groupedReminders: { [key: string]: any[] } = {};
    (data || []).forEach((reminder: any) => {
      const date = reminder.scheduled_date;
      if (!groupedReminders[date]) {
        groupedReminders[date] = [];
      }
      groupedReminders[date].push(reminder);
    });

    return groupedReminders;
  }

  /**
   * Mark reminder as completed
   * @param reminderId - Reminder ID
   * @param userId - User ID
   * @param completionData - Completion data
   * @returns Completion record
   */
  async markAsCompleted(reminderId: string, userId: string, completionData: any = {}): Promise<any> {
    // Update reminder status
    const { data: updatedReminder, error: updateError } = await supabaseAdmin
      .from(this.tableName)
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', reminderId)
      .eq('user_id', userId)
      .select()
      .single();

    if (updateError) {
      throw new Error(`Failed to mark reminder as completed: ${updateError.message}`);
    }

    // Create completion record
    const { data: completion, error: completionError } = await supabaseAdmin
      .from('reminder_completions')
      .insert([{
        reminder_id: reminderId,
        user_id: userId,
        completed_date: new Date().toISOString().split('T')[0],
        completed_time: new Date().toISOString(),
        completion_type: 'completed',
        notes: completionData.notes || null,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (completionError) {
      throw new Error(`Failed to create completion record: ${completionError.message}`);
    }

    return {
      reminder: updatedReminder,
      completion
    };
  }

  /**
   * Mark reminder as skipped
   * @param reminderId - Reminder ID
   * @param userId - User ID
   * @param skipData - Skip data
   * @returns Skip record
   */
  async markAsSkipped(reminderId: string, userId: string, skipData: any = {}): Promise<any> {
    // Update reminder status
    const { data: updatedReminder, error: updateError } = await supabaseAdmin
      .from(this.tableName)
      .update({
        status: 'skipped',
        skipped_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', reminderId)
      .eq('user_id', userId)
      .select()
      .single();

    if (updateError) {
      throw new Error(`Failed to mark reminder as skipped: ${updateError.message}`);
    }

    // Create completion record
    const { data: completion, error: completionError } = await supabaseAdmin
      .from('reminder_completions')
      .insert([{
        reminder_id: reminderId,
        user_id: userId,
        completed_date: new Date().toISOString().split('T')[0],
        completed_time: new Date().toISOString(),
        completion_type: 'skipped',
        notes: skipData.notes || null,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (completionError) {
      throw new Error(`Failed to create skip record: ${completionError.message}`);
    }

    return {
      reminder: updatedReminder,
      completion
    };
  }

  /**
   * Mark reminder as missed
   * @param reminderId - Reminder ID
   * @param userId - User ID
   * @param missData - Miss data
   * @returns Miss record
   */
  async markAsMissed(reminderId: string, userId: string, missData: any = {}): Promise<any> {
    // Get reminder details first
    const { data: reminder, error: reminderError } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('id', reminderId)
      .eq('user_id', userId)
      .single();

    if (reminderError) {
      throw new Error(`Failed to get reminder: ${reminderError.message}`);
    }

    // Update reminder status
    const { data: updatedReminder, error: updateError } = await supabaseAdmin
      .from(this.tableName)
      .update({
        status: 'missed',
        missed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', reminderId)
      .eq('user_id', userId)
      .select()
      .single();

    if (updateError) {
      throw new Error(`Failed to mark reminder as missed: ${updateError.message}`);
    }

    // Create missed reminder record
    const { data: missedRecord, error: missedError } = await supabaseAdmin
      .from('reminder_missed')
      .insert([{
        reminder_id: reminderId,
        user_id: userId,
        missed_date: new Date().toISOString().split('T')[0],
        missed_time: new Date().toISOString(),
        original_scheduled_time: reminder.scheduled_time,
        can_reschedule: true,
        notes: missData.notes || null,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (missedError) {
      throw new Error(`Failed to create missed record: ${missedError.message}`);
    }

    return {
      reminder: updatedReminder,
      missed: missedRecord
    };
  }

  /**
   * Reschedule missed reminder
   * @param reminderId - Reminder ID
   * @param userId - User ID
   * @param rescheduleData - Reschedule data
   * @returns Updated reminder
   */
  async rescheduleReminder(reminderId: string, userId: string, rescheduleData: any): Promise<Reminder> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        status: 'active',
        scheduled_date: rescheduleData.scheduledDate || new Date().toISOString().split('T')[0],
        scheduled_time: rescheduleData.scheduledTime,
        reminder_time: rescheduleData.scheduledTime,
        missed_at: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', reminderId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to reschedule reminder: ${error.message}`);
    }

    return data as Reminder;
  }

  /**
   * Get reminder statistics
   * @param userId - User ID
   * @param days - Number of days to analyze
   * @returns Reminder statistics
   */
  async getReminderStats(userId: string, days: number = 7): Promise<any> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const { data: reminders, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .gte('scheduled_date', startDate.toISOString().split('T')[0])
      .lte('scheduled_date', endDate.toISOString().split('T')[0]);

    if (error) {
      throw new Error(`Failed to get reminder stats: ${error.message}`);
    }

    // Calculate statistics
    const stats: any = {
      total: reminders.length,
      active: reminders.filter((r: any) => r.status === 'active').length,
      completed: reminders.filter((r: any) => r.status === 'completed').length,
      missed: reminders.filter((r: any) => r.status === 'missed').length,
      skipped: reminders.filter((r: any) => r.status === 'skipped').length,
      completionRate: 0,
      categories: {}
    };

    // Calculate completion rate
    if (stats.total > 0) {
      stats.completionRate = Math.round(((stats.completed + stats.skipped) / stats.total) * 100);
    }

    // Group by category
    reminders.forEach((reminder: any) => {
      const category = reminder.category;
      if (!stats.categories[category]) {
        stats.categories[category] = {
          total: 0,
          completed: 0,
          missed: 0,
          skipped: 0,
          active: 0
        };
      }
      stats.categories[category].total++;
      stats.categories[category][reminder.status]++;
    });

    return stats;
  }

  /**
   * Check if all active reminders are completed
   * @param userId - User ID
   * @param date - Date to check (YYYY-MM-DD)
   * @returns True if all completed
   */
  async areAllRemindersCompleted(userId: string, date: string | null = null): Promise<boolean> {
    const checkDate = date || new Date().toISOString().split('T')[0];
    
    const { data: activeReminders, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .eq('scheduled_date', checkDate);

    if (error) {
      throw new Error(`Failed to check reminder completion: ${error.message}`);
    }

    return activeReminders.length === 0;
  }

  /**
   * Create reminder with enhanced data
   * @param reminderData - Enhanced reminder data
   * @returns Created reminder
   */
  async createEnhanced(reminderData: any): Promise<Reminder> {
    const enhancedData = {
      ...reminderData,
      status: reminderData.status || 'active',
      scheduled_date: reminderData.scheduledDate || new Date().toISOString().split('T')[0],
      scheduled_time: reminderData.scheduledTime || reminderData.reminder_time,
      reminder_name: reminderData.reminderName || reminderData.category,
      is_recurring: reminderData.isRecurring || false,
      recurrence_pattern: reminderData.recurrencePattern || 'daily',
      recurrence_end_date: reminderData.recurrenceEndDate || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    return this.create(enhancedData);
  }
}

export default new ReminderModel();

