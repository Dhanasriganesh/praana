import { supabaseAdmin } from '../config/database';
import { UserFoodLog } from '../types';

/**
 * User Food Log Model
 * Handles user food logging and meal tracking
 */

class UserFoodLogModel {
  private tableName = 'user_food_logs';

  /**
   * Create a new food log entry
   * @param logData - Food log data
   * @returns Created food log
   */
  async create(logData: Partial<UserFoodLog>): Promise<UserFoodLog> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([{
        ...logData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create food log: ${error.message}`);
    }

    return data as UserFoodLog;
  }

  /**
   * Get user's food logs for a specific date
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD format)
   * @returns Array of food logs
   */
  async getByDate(userId: string, date: string): Promise<any[]> {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date(date);
    endDate.setHours(23, 59, 59, 999);

    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select(`
        *,
        food_items (
          id,
          name,
          brand,
          category,
          serving_size_g,
          serving_description,
          image_url
        )
      `)
      .eq('user_id', userId)
      .gte('logged_at', startDate.toISOString())
      .lte('logged_at', endDate.toISOString())
      .order('logged_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get food logs by date: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get user's food logs for a date range
   * @param userId - User ID
   * @param startDate - Start date (YYYY-MM-DD format)
   * @param endDate - End date (YYYY-MM-DD format)
   * @returns Array of food logs
   */
  async getByDateRange(userId: string, startDate: string, endDate: string): Promise<any[]> {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select(`
        *,
        food_items (
          id,
          name,
          brand,
          category,
          serving_size_g,
          serving_description,
          image_url
        )
      `)
      .eq('user_id', userId)
      .gte('logged_at', start.toISOString())
      .lte('logged_at', end.toISOString())
      .order('logged_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get food logs by date range: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get user's food logs grouped by meal type for a specific date
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD format)
   * @returns Food logs grouped by meal type
   */
  async getByMealType(userId: string, date: string): Promise<any> {
    const logs = await this.getByDate(userId, date);
    
    const groupedLogs: any = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: []
    };

    logs.forEach((log: any) => {
      if (groupedLogs[log.meal_type]) {
        groupedLogs[log.meal_type].push(log);
      }
    });

    return groupedLogs;
  }

  /**
   * Update a food log entry
   * @param logId - Food log ID
   * @param updateData - Data to update
   * @returns Updated food log
   */
  async update(logId: string, updateData: Partial<UserFoodLog>): Promise<UserFoodLog> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', logId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update food log: ${error.message}`);
    }

    return data as UserFoodLog;
  }

  /**
   * Delete a food log entry
   * @param logId - Food log ID
   * @returns Success status
   */
  async delete(logId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from(this.tableName)
      .delete()
      .eq('id', logId);

    if (error) {
      throw new Error(`Failed to delete food log: ${error.message}`);
    }

    return true;
  }

  /**
   * Get nutritional summary for a date
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD format)
   * @returns Nutritional summary
   */
  async getNutritionalSummary(userId: string, date: string): Promise<any> {
    const logs = await this.getByDate(userId, date);
    
    const summary: any = {
      total_calories: 0,
      total_protein: 0,
      total_carbs: 0,
      total_sugars: 0,
      total_added_sugars: 0,
      total_fat: 0,
      total_saturated_fat: 0,
      total_trans_fat: 0,
      total_sodium: 0,
      meal_count: {
        breakfast: 0,
        lunch: 0,
        dinner: 0,
        snack: 0
      },
      color_summary: {
        green_count: 0,
        orange_count: 0,
        red_count: 0
      }
    };

    logs.forEach((log: any) => {
      summary.total_calories += parseFloat(log.calories || 0);
      summary.total_protein += parseFloat(log.protein || 0);
      summary.total_carbs += parseFloat(log.carbs || 0);
      summary.total_sugars += parseFloat(log.total_sugars || 0);
      summary.total_added_sugars += parseFloat(log.added_sugars || 0);
      summary.total_fat += parseFloat(log.total_fat || 0);
      summary.total_saturated_fat += parseFloat(log.saturated_fat || 0);
      summary.total_trans_fat += parseFloat(log.trans_fat || 0);
      summary.total_sodium += parseFloat(log.sodium || 0);
      
      summary.meal_count[log.meal_type]++;

      // Count color indicators
      [log.calories_color, log.saturated_fat_color, log.sodium_color, log.added_sugars_color]
        .forEach((color: string) => {
          if (color === 'green') summary.color_summary.green_count++;
          else if (color === 'orange') summary.color_summary.orange_count++;
          else if (color === 'red') summary.color_summary.red_count++;
        });
    });

    return summary;
  }

  /**
   * Get user's recent food logs
   * @param userId - User ID
   * @param limit - Maximum number of logs
   * @returns Array of recent food logs
   */
  async getRecent(userId: string, limit: number = 10): Promise<any[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select(`
        *,
        food_items (
          id,
          name,
          brand,
          category,
          image_url
        )
      `)
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get recent food logs: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get food logs with nutritional highlights (for display)
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD format)
   * @param mealType - Meal type (optional)
   * @returns Food logs with highlights
   */
  async getWithHighlights(userId: string, date: string, mealType: string | null = null): Promise<any[]> {
    let query = supabaseAdmin
      .from(this.tableName)
      .select(`
        id,
        meal_type,
        quantity,
        calories,
        calories_color,
        saturated_fat,
        saturated_fat_color,
        sodium,
        sodium_color,
        added_sugars,
        added_sugars_color,
        logged_at,
        food_items (
          id,
          name,
          brand,
          image_url
        )
      `)
      .eq('user_id', userId)
      .gte('logged_at', `${date}T00:00:00`)
      .lte('logged_at', `${date}T23:59:59`)
      .order('logged_at', { ascending: true });

    if (mealType) {
      query = query.eq('meal_type', mealType);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get food logs with highlights: ${error.message}`);
    }

    return data || [];
  }
}

export default new UserFoodLogModel();

