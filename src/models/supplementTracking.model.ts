import { supabaseAdmin } from '../config/database';
import { Supplement, SupplementLog } from '../types';

/**
 * Supplement Tracking Model
 * Handles supplement inventory, intake logs, reminders, and progress tracking
 */

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

class SupplementTrackingModel {
  private inventoryTable = 'supplement_inventory';
  private intakeLogsTable = 'supplement_intake_logs';
  private remindersTable = 'supplement_reminders';
  private progressTable = 'supplement_daily_progress';

  /**
   * Create a new supplement in inventory
   * @param supplementData - Supplement data
   * @returns Created supplement
   */
  async createSupplement(supplementData: Partial<Supplement>): Promise<Supplement> {
    const { data, error } = await supabaseAdmin
      .from(this.inventoryTable)
      .insert([supplementData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create supplement: ${error.message}`);
    }

    return data as Supplement;
  }

  /**
   * Get all supplements for a user
   * @param userId - User ID
   * @param activeOnly - Get only active supplements
   * @returns Array of user supplements
   */
  async getUserSupplements(userId: string, activeOnly: boolean = true): Promise<Supplement[]> {
    let query = supabaseAdmin
      .from(this.inventoryTable)
      .select('*')
      .eq('user_id', userId)
      .order('supplement_name', { ascending: true });

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get user supplements: ${error.message}`);
    }

    return (data || []) as Supplement[];
  }

  /**
   * Get supplement by ID
   * @param supplementId - Supplement ID
   * @param userId - User ID
   * @returns Supplement data or null
   */
  async getSupplementById(supplementId: string, userId: string): Promise<Supplement | null> {
    const { data, error } = await supabaseAdmin
      .from(this.inventoryTable)
      .select('*')
      .eq('id', supplementId)
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get supplement: ${error.message}`);
    }

    return data as Supplement | null;
  }

  /**
   * Update supplement
   * @param supplementId - Supplement ID
   * @param userId - User ID
   * @param updateData - Data to update
   * @returns Updated supplement
   */
  async updateSupplement(supplementId: string, userId: string, updateData: Partial<Supplement>): Promise<Supplement> {
    const { data, error } = await supabaseAdmin
      .from(this.inventoryTable)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', supplementId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update supplement: ${error.message}`);
    }

    return data as Supplement;
  }

  /**
   * Delete supplement
   * @param supplementId - Supplement ID
   * @param userId - User ID
   * @returns Success status
   */
  async deleteSupplement(supplementId: string, userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from(this.inventoryTable)
      .delete()
      .eq('id', supplementId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete supplement: ${error.message}`);
    }

    return true;
  }

  /**
   * Log supplement intake
   * @param intakeData - Intake data
   * @returns Created intake log
   */
  async logIntake(intakeData: Partial<SupplementLog>): Promise<SupplementLog> {
    const { data, error } = await supabaseAdmin
      .from(this.intakeLogsTable)
      .insert([intakeData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to log supplement intake: ${error.message}`);
    }

    return data as SupplementLog;
  }

  /**
   * Get supplement intake logs for a user
   * @param userId - User ID
   * @param date - Date filter (YYYY-MM-DD)
   * @param days - Number of days to look back
   * @returns Array of intake logs
   */
  async getIntakeLogs(userId: string, date: string | null = null, days: number = 7): Promise<any[]> {
    let query = supabaseAdmin
      .from(this.intakeLogsTable)
      .select(`
        *,
        supplement_inventory (
          supplement_name,
          dosage_unit,
          supplement_type
        )
      `)
      .eq('user_id', userId)
      .order('intake_time', { ascending: false });

    if (date) {
      query = query.eq('intake_date', date);
    } else {
      // Get logs for the last N days
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);
      
      query = query
        .gte('intake_date', startDate.toISOString().split('T')[0])
        .lte('intake_date', endDate.toISOString().split('T')[0]);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get intake logs: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get today's supplement intake summary
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD)
   * @returns Today's intake summary
   */
  async getTodayIntakeSummary(userId: string, date: string | null = null): Promise<any> {
    const targetDate = date || new Date().toISOString().split('T')[0];
    
    // Get user's active supplements
    const supplements = await this.getUserSupplements(userId, true);
    
    // Get today's intake logs
    const intakeLogs = await this.getIntakeLogs(userId, targetDate, 1);
    
    // Group intake by supplement
    const intakeBySupplement: any = {};
    intakeLogs.forEach((log: any) => {
      const supplementId = log.supplement_id;
      if (!intakeBySupplement[supplementId]) {
        intakeBySupplement[supplementId] = {
          supplement: log.supplement_inventory,
          totalTaken: 0,
          logs: []
        };
      }
      intakeBySupplement[supplementId].totalTaken += parseFloat(log.dosage_taken);
      intakeBySupplement[supplementId].logs.push(log);
    });

    // Create summary for each supplement
    const supplementSummary = supplements.map((supplement: any) => {
      const intake = intakeBySupplement[supplement.id] || {
        totalTaken: 0,
        logs: []
      };

      return {
        supplement: {
          id: supplement.id,
          name: supplement.supplement_name,
          dosage: supplement.dosage_amount,
          unit: supplement.dosage_unit,
          type: supplement.supplement_type,
          reminderTime: supplement.reminder_time,
          repeatDays: supplement.repeat_days || []
        },
        intake: {
          totalTaken: intake.totalTaken,
          logs: intake.logs,
          isTaken: intake.totalTaken > 0,
          lastTaken: intake.logs.length > 0 ? intake.logs[0].intake_time : null
        }
      };
    });

    return {
      date: targetDate,
      totalSupplements: supplements.length,
      takenSupplements: supplementSummary.filter((s: any) => s.intake.isTaken).length,
      supplements: supplementSummary
    };
  }

  /**
   * Create supplement reminder
   * @param reminderData - Reminder data
   * @returns Created reminder
   */
  async createReminder(reminderData: any): Promise<any> {
    const { data, error } = await supabaseAdmin
      .from(this.remindersTable)
      .insert([reminderData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create supplement reminder: ${error.message}`);
    }

    return data;
  }

  /**
   * Get supplement reminders for a user
   * @param userId - User ID
   * @param activeOnly - Get only active reminders
   * @returns Array of reminders
   */
  async getUserReminders(userId: string, activeOnly: boolean = true): Promise<any[]> {
    let query = supabaseAdmin
      .from(this.remindersTable)
      .select(`
        *,
        supplement_inventory (
          supplement_name,
          dosage_unit,
          supplement_type
        )
      `)
      .eq('user_id', userId)
      .order('reminder_time', { ascending: true });

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get supplement reminders: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Update supplement reminder
   * @param reminderId - Reminder ID
   * @param userId - User ID
   * @param updateData - Data to update
   * @returns Updated reminder
   */
  async updateReminder(reminderId: string, userId: string, updateData: any): Promise<any> {
    const { data, error } = await supabaseAdmin
      .from(this.remindersTable)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', reminderId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update supplement reminder: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete supplement reminder
   * @param reminderId - Reminder ID
   * @param userId - User ID
   * @returns Success status
   */
  async deleteReminder(reminderId: string, userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from(this.remindersTable)
      .delete()
      .eq('id', reminderId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete supplement reminder: ${error.message}`);
    }

    return true;
  }

  /**
   * Get supplement daily progress
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD)
   * @returns Daily progress or null
   */
  async getDailyProgress(userId: string, date: string | null = null): Promise<any | null> {
    const targetDate = date || new Date().toISOString().split('T')[0];
    
    const { data, error } = await supabaseAdmin
      .from(this.progressTable)
      .select('*')
      .eq('user_id', userId)
      .eq('progress_date', targetDate)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get daily progress: ${error.message}`);
    }

    return data;
  }

  /**
   * Update or create daily progress
   * @param userId - User ID
   * @param progressData - Progress data
   * @returns Updated/created progress
   */
  async updateDailyProgress(userId: string, progressData: any): Promise<any> {
    const targetDate = progressData.progress_date || new Date().toISOString().split('T')[0];
    
    // Try to update first
    const { data: existing, error: selectError } = await supabaseAdmin
      .from(this.progressTable)
      .select('*')
      .eq('user_id', userId)
      .eq('progress_date', targetDate)
      .single();

    if (selectError && selectError.code === 'PGRST116') {
      // No existing record, create new one
      const { data, error } = await supabaseAdmin
        .from(this.progressTable)
        .insert([{
          user_id: userId,
          progress_date: targetDate,
          ...progressData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create daily progress: ${error.message}`);
      }

      return data;
    } else if (selectError) {
      throw new Error(`Failed to get daily progress: ${selectError.message}`);
    } else {
      // Update existing record
      const { data, error } = await supabaseAdmin
        .from(this.progressTable)
        .update({
          ...progressData,
          updated_at: new Date().toISOString()
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update daily progress: ${error.message}`);
      }

      return data;
    }
  }

  /**
   * Get supplement statistics
   * @param userId - User ID
   * @param days - Number of days to analyze
   * @returns Supplement statistics
   */
  async getSupplementStats(userId: string, days: number = 30): Promise<any> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    // Get supplements
    const supplements = await this.getUserSupplements(userId, true);
    
    // Get intake logs for the period
    const intakeLogs = await this.getIntakeLogs(userId, null, days);
    
    // Get daily progress records
    const { data: progressRecords, error: progressError } = await supabaseAdmin
      .from(this.progressTable)
      .select('*')
      .eq('user_id', userId)
      .gte('progress_date', startDate.toISOString().split('T')[0])
      .lte('progress_date', endDate.toISOString().split('T')[0])
      .order('progress_date', { ascending: false });

    if (progressError) {
      throw new Error(`Failed to get progress records: ${progressError.message}`);
    }

    // Calculate statistics
    const stats: any = {
      totalSupplements: supplements.length,
      totalIntakeLogs: intakeLogs.length,
      totalDays: days,
      averageIntakePerDay: 0,
      mostTakenSupplement: null,
      consistencyRate: 0,
      supplements: {}
    };

    // Calculate average intake per day
    if (intakeLogs.length > 0) {
      stats.averageIntakePerDay = Math.round(intakeLogs.length / days * 10) / 10;
    }

    // Calculate consistency rate from progress records
    if (progressRecords && progressRecords.length > 0) {
      const completedDays = progressRecords.filter((p: any) => p.is_goal_achieved).length;
      stats.consistencyRate = Math.round((completedDays / progressRecords.length) * 100);
    }

    // Group intake by supplement
    const intakeBySupplement: any = {};
    intakeLogs.forEach((log: any) => {
      const supplementId = log.supplement_id;
      if (!intakeBySupplement[supplementId]) {
        intakeBySupplement[supplementId] = {
          name: log.supplement_inventory?.supplement_name || 'Unknown',
          totalTaken: 0,
          daysTaken: new Set(),
          logs: []
        };
      }
      intakeBySupplement[supplementId].totalTaken += parseFloat(log.dosage_taken);
      intakeBySupplement[supplementId].daysTaken.add(log.intake_date);
      intakeBySupplement[supplementId].logs.push(log);
    });

    // Find most taken supplement
    let maxTaken = 0;
    Object.entries(intakeBySupplement).forEach(([supplementId, data]: [string, any]) => {
      if (data.totalTaken > maxTaken) {
        maxTaken = data.totalTaken;
        stats.mostTakenSupplement = {
          id: supplementId,
          name: data.name,
          totalTaken: data.totalTaken,
          daysTaken: data.daysTaken.size
        };
      }
      
      stats.supplements[supplementId] = {
        name: data.name,
        totalTaken: data.totalTaken,
        daysTaken: data.daysTaken.size,
        consistencyRate: Math.round((data.daysTaken.size / days) * 100)
      };
    });

    return stats;
  }

  /**
   * Validate supplement data
   * @param supplementData - Supplement data to validate
   * @returns Validation result
   */
  validateSupplementData(supplementData: any): ValidationResult {
    const errors: string[] = [];

    // Validate supplement name
    if (!supplementData.supplement_name || supplementData.supplement_name.trim().length === 0) {
      errors.push('Supplement name is required');
    }

    // Validate dosage amount
    if (!supplementData.dosage_amount || supplementData.dosage_amount <= 0) {
      errors.push('Dosage amount must be greater than 0');
    }

    // Validate dosage unit
    if (!supplementData.dosage_unit || supplementData.dosage_unit.trim().length === 0) {
      errors.push('Dosage unit is required');
    }

    // Validate repeat days (if provided)
    if (supplementData.repeat_days) {
      if (!Array.isArray(supplementData.repeat_days)) {
        errors.push('Repeat days must be an array');
      } else {
        const invalidDays = supplementData.repeat_days.filter((day: any) => 
          typeof day !== 'number' || day < 0 || day > 6
        );
        if (invalidDays.length > 0) {
          errors.push('Invalid repeat days (must be 0-6)');
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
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
   * Format repeat days for display
   * @param repeatDays - Array of day numbers
   * @returns Formatted days string
   */
  formatRepeatDays(repeatDays: number[]): string {
    const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    return repeatDays.map(day => dayNames[day]).join(', ');
  }
}

export default new SupplementTrackingModel();








