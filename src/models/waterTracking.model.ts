import { supabaseAdmin } from '../config/database';

/**
 * Water Tracking Model
 * Handles water tracking data operations
 */

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

interface UnitConversions {
  [key: string]: number;
}

class WaterTrackingModel {
  private goalsTableName = 'water_tracking_goals';
  private intakeLogsTableName = 'water_intake_logs';
  private dailyProgressTableName = 'water_daily_progress';
  
  // Default values
  private defaultGlassSize = 250; // ml
  private defaultDailyGoal = 2000; // ml (8 glasses of 250ml each)
  private defaultReminderInterval = 60; // minutes
  
  // Unit conversion factors
  private unitConversions: UnitConversions = {
    ml: 1,
    oz: 29.5735, // 1 oz = 29.5735 ml
    cups: 236.588 // 1 cup = 236.588 ml
  };

  /**
   * Create or update water tracking goal for a user
   * @param userId - User ID
   * @param goalData - Goal data
   * @returns Created/updated goal
   */
  async setGoal(userId: string, goalData: any): Promise<any> {
    // Check if goal already exists
    const existingGoal = await this.getGoal(userId);
    
    if (existingGoal) {
      // Update existing goal
      const { data, error } = await supabaseAdmin
        .from(this.goalsTableName)
        .update({
          ...goalData,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update water goal: ${error.message}`);
      }

      return data;
    } else {
      // Create new goal
      const { data, error } = await supabaseAdmin
        .from(this.goalsTableName)
        .insert([{
          user_id: userId,
          ...goalData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create water goal: ${error.message}`);
      }

      return data;
    }
  }

  /**
   * Get water tracking goal for a user
   * @param userId - User ID
   * @returns Water goal or null
   */
  async getGoal(userId: string): Promise<any | null> {
    const { data, error } = await supabaseAdmin
      .from(this.goalsTableName)
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get water goal: ${error.message}`);
    }

    return data;
  }

  /**
   * Log water intake
   * @param intakeData - Intake data
   * @returns Created intake log
   */
  async logIntake(intakeData: any): Promise<any> {
    const { data, error } = await supabaseAdmin
      .from(this.intakeLogsTableName)
      .insert([{
        ...intakeData,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to log water intake: ${error.message}`);
    }

    // Update daily progress
    await this.updateDailyProgress(intakeData.user_id, intakeData.intake_date);

    return data;
  }

  /**
   * Get water intake logs for a user and date
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD)
   * @returns Intake logs
   */
  async getIntakeLogs(userId: string, date: string | null = null): Promise<any[]> {
    let query = supabaseAdmin
      .from(this.intakeLogsTableName)
      .select('*')
      .eq('user_id', userId)
      .order('intake_time', { ascending: false });

    if (date) {
      query = query.eq('intake_date', date);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get water intake logs: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Update daily progress
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD)
   * @returns Updated progress
   */
  async updateDailyProgress(userId: string, date: string): Promise<any> {
    // Get user's goal
    const goal = await this.getGoal(userId);
    if (!goal) {
      throw new Error('Water goal not found');
    }

    // Get total intake for the date
    const intakeLogs = await this.getIntakeLogs(userId, date);
    const totalIntakeMl = intakeLogs.reduce((sum: number, log: any) => sum + log.amount_ml, 0);
    const totalIntakeGlasses = intakeLogs.reduce((sum: number, log: any) => sum + parseFloat(log.amount_glasses), 0);

    // Calculate progress
    const progressPercentage = (totalIntakeMl / goal.daily_goal_ml) * 100;
    const isGoalAchieved = totalIntakeMl >= goal.daily_goal_ml;

    // Calculate next suggested intake time
    const lastIntake = intakeLogs.length > 0 ? new Date(intakeLogs[0].intake_time) : null;
    const nextSuggestedIntake = lastIntake ? 
      new Date(lastIntake.getTime() + (goal.reminder_interval_minutes * 60 * 1000)) : 
      null;

    // Check if progress record exists
    const { data: existingProgress, error: existingError } = await supabaseAdmin
      .from(this.dailyProgressTableName)
      .select('*')
      .eq('user_id', userId)
      .eq('progress_date', date)
      .single();

    if (existingError && existingError.code !== 'PGRST116') {
      throw new Error(`Failed to check daily progress: ${existingError.message}`);
    }

    if (existingProgress) {
      // Update existing progress
      const { data, error } = await supabaseAdmin
        .from(this.dailyProgressTableName)
        .update({
          total_intake_ml: totalIntakeMl,
          total_intake_glasses: totalIntakeGlasses,
          goal_glasses: goal.daily_goal_glasses,
          goal_ml: goal.daily_goal_ml,
          progress_percentage: parseFloat(progressPercentage.toFixed(2)),
          is_goal_achieved: isGoalAchieved,
          last_intake_time: intakeLogs.length > 0 ? intakeLogs[0].intake_time : null,
          next_suggested_intake: nextSuggestedIntake ? nextSuggestedIntake.toISOString() : null,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .eq('progress_date', date)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update daily progress: ${error.message}`);
      }

      return data;
    } else {
      // Create new progress record
      const { data, error } = await supabaseAdmin
        .from(this.dailyProgressTableName)
        .insert([{
          user_id: userId,
          progress_date: date,
          total_intake_ml: totalIntakeMl,
          total_intake_glasses: totalIntakeGlasses,
          goal_glasses: goal.daily_goal_glasses,
          goal_ml: goal.daily_goal_ml,
          progress_percentage: parseFloat(progressPercentage.toFixed(2)),
          is_goal_achieved: isGoalAchieved,
          last_intake_time: intakeLogs.length > 0 ? intakeLogs[0].intake_time : null,
          next_suggested_intake: nextSuggestedIntake ? nextSuggestedIntake.toISOString() : null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create daily progress: ${error.message}`);
      }

      return data;
    }
  }

  /**
   * Get daily progress for a user and date
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD)
   * @returns Daily progress or null
   */
  async getDailyProgress(userId: string, date: string): Promise<any | null> {
    const { data, error } = await supabaseAdmin
      .from(this.dailyProgressTableName)
      .select('*')
      .eq('user_id', userId)
      .eq('progress_date', date)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get daily progress: ${error.message}`);
    }

    return data;
  }

  /**
   * Get water tracking dashboard data
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD)
   * @returns Dashboard data
   */
  async getDashboardData(userId: string, date: string): Promise<any> {
    const goal = await this.getGoal(userId);
    const progress = await this.getDailyProgress(userId, date);
    const intakeLogs = await this.getIntakeLogs(userId, date);

    // If no goal exists, create default goal
    if (!goal) {
      await this.setGoal(userId, {
        daily_goal_glasses: 8,
        daily_goal_ml: this.defaultDailyGoal,
        glass_size_ml: this.defaultGlassSize,
        preferred_unit: 'ml',
        show_glasses: true,
        reminders_enabled: true,
        reminder_interval_minutes: this.defaultReminderInterval,
        reminder_start_time: '08:00:00',
        reminder_end_time: '22:00:00'
      });
      return this.getDashboardData(userId, date);
    }

    // If no progress exists, create it
    if (!progress) {
      await this.updateDailyProgress(userId, date);
      return this.getDashboardData(userId, date);
    }

    return {
      goal,
      progress,
      intakeLogs,
      todayIntake: progress.total_intake_ml,
      todayGlasses: progress.total_intake_glasses,
      goalGlasses: goal.daily_goal_glasses,
      goalMl: goal.daily_goal_ml,
      progressPercentage: progress.progress_percentage,
      isGoalAchieved: progress.is_goal_achieved,
      lastIntakeTime: progress.last_intake_time,
      nextSuggestedIntake: progress.next_suggested_intake,
      glassSize: goal.glass_size_ml
    };
  }

  /**
   * Convert units
   * @param amount - Amount to convert
   * @param fromUnit - Source unit
   * @param toUnit - Target unit
   * @returns Converted amount
   */
  convertUnits(amount: number, fromUnit: string, toUnit: string): number {
    if (fromUnit === toUnit) return amount;
    
    const fromFactor = this.unitConversions[fromUnit] || 1;
    const toFactor = this.unitConversions[toUnit] || 1;
    
    return parseFloat((amount * fromFactor / toFactor).toFixed(2));
  }

  /**
   * Calculate glasses from ml
   * @param ml - Milliliters
   * @param glassSize - Glass size in ml
   * @returns Number of glasses
   */
  calculateGlasses(ml: number, glassSize: number): number {
    return parseFloat((ml / glassSize).toFixed(1));
  }

  /**
   * Calculate ml from glasses
   * @param glasses - Number of glasses
   * @param glassSize - Glass size in ml
   * @returns Milliliters
   */
  calculateMl(glasses: number, glassSize: number): number {
    return Math.round(glasses * glassSize);
  }

  /**
   * Get hydration tips
   * @returns Array of hydration tips
   */
  getHydrationTips(): string[] {
    return [
      "💧 Staying hydrated boosts your energy ⚡, focus 🧠 & digestion ‼️",
      "🌅 Start your day with a glass of water to kickstart your metabolism",
      "🍋 Add lemon slices to your water for a refreshing twist",
      "📱 Set reminders throughout the day to stay on track",
      "🥤 Keep a water bottle nearby to make drinking easier",
      "🍉 Eat water-rich foods like watermelon and cucumber",
      "⏰ Drink water before meals to help with digestion",
      "🏃‍♀️ Hydrate before, during, and after exercise"
    ];
  }

  /**
   * Get random hydration tip
   * @returns Random hydration tip
   */
  getRandomTip(): string {
    const tips = this.getHydrationTips();
    return tips[Math.floor(Math.random() * tips.length)];
  }

  /**
   * Validate goal data
   * @param goalData - Goal data to validate
   * @returns Validation result
   */
  validateGoalData(goalData: any): ValidationResult {
    const errors: string[] = [];

    if (goalData.daily_goal_glasses && (goalData.daily_goal_glasses < 1 || goalData.daily_goal_glasses > 20)) {
      errors.push('Daily goal glasses must be between 1 and 20');
    }

    if (goalData.daily_goal_ml && (goalData.daily_goal_ml < 500 || goalData.daily_goal_ml > 5000)) {
      errors.push('Daily goal in ml must be between 500 and 5000');
    }

    if (goalData.glass_size_ml && (goalData.glass_size_ml < 100 || goalData.glass_size_ml > 500)) {
      errors.push('Glass size must be between 100 and 500 ml');
    }

    if (goalData.preferred_unit && !['ml', 'oz', 'cups'].includes(goalData.preferred_unit)) {
      errors.push('Preferred unit must be ml, oz, or cups');
    }

    if (goalData.reminder_interval_minutes && (goalData.reminder_interval_minutes < 15 || goalData.reminder_interval_minutes > 240)) {
      errors.push('Reminder interval must be between 15 and 240 minutes');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate intake data
   * @param intakeData - Intake data to validate
   * @returns Validation result
   */
  validateIntakeData(intakeData: any): ValidationResult {
    const errors: string[] = [];

    if (!intakeData.user_id) {
      errors.push('User ID is required');
    }

    if (!intakeData.amount_ml || intakeData.amount_ml <= 0) {
      errors.push('Amount in ml must be greater than 0');
    }

    if (intakeData.amount_ml && intakeData.amount_ml > 1000) {
      errors.push('Single intake amount cannot exceed 1000 ml');
    }

    if (!intakeData.amount_glasses || intakeData.amount_glasses <= 0) {
      errors.push('Amount in glasses must be greater than 0');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default new WaterTrackingModel();








