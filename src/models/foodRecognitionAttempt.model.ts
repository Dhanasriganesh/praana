import { supabaseAdmin } from '../config/database';
import { FoodRecognitionAttempt } from '../types';

/**
 * Food Recognition Attempt Model
 * Handles food recognition attempts and results
 */

class FoodRecognitionAttemptModel {
  private tableName = 'food_recognition_attempts';

  /**
   * Create a new recognition attempt
   * @param attemptData - Recognition attempt data
   * @returns Created recognition attempt
   */
  async create(attemptData: Partial<FoodRecognitionAttempt>): Promise<FoodRecognitionAttempt> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([{
        ...attemptData,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create recognition attempt: ${error.message}`);
    }

    return data as FoodRecognitionAttempt;
  }

  /**
   * Update recognition attempt with results
   * @param attemptId - Recognition attempt ID
   * @param updateData - Update data
   * @returns Updated recognition attempt
   */
  async update(attemptId: string, updateData: Partial<FoodRecognitionAttempt>): Promise<FoodRecognitionAttempt> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        ...updateData,
        processed_at: new Date().toISOString()
      })
      .eq('id', attemptId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update recognition attempt: ${error.message}`);
    }

    return data as FoodRecognitionAttempt;
  }

  /**
   * Get recognition attempt by ID
   * @param attemptId - Recognition attempt ID
   * @returns Recognition attempt data or null
   */
  async findById(attemptId: string): Promise<FoodRecognitionAttempt | null> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('id', attemptId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to find recognition attempt: ${error.message}`);
    }

    return data as FoodRecognitionAttempt | null;
  }

  /**
   * Get user's recent recognition attempts
   * @param userId - User ID
   * @param limit - Maximum number of attempts
   * @returns Array of recognition attempts
   */
  async getRecentByUser(userId: string, limit: number = 10): Promise<FoodRecognitionAttempt[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get recent recognition attempts: ${error.message}`);
    }

    return (data || []) as FoodRecognitionAttempt[];
  }

  /**
   * Check for duplicate image hash
   * @param imageHash - Image hash
   * @param userId - User ID
   * @returns Existing attempt or null
   */
  async findByImageHash(imageHash: string, userId: string): Promise<FoodRecognitionAttempt | null> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('image_hash', imageHash)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      throw new Error(`Failed to find by image hash: ${error.message}`);
    }

    return data && data.length > 0 ? data[0] as FoodRecognitionAttempt : null;
  }

  /**
   * Get pending recognition attempts
   * @param limit - Maximum number of attempts
   * @returns Array of pending attempts
   */
  async getPending(limit: number = 50): Promise<FoodRecognitionAttempt[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get pending recognition attempts: ${error.message}`);
    }

    return (data || []) as FoodRecognitionAttempt[];
  }

  /**
   * Update attempt status
   * @param attemptId - Recognition attempt ID
   * @param status - New status
   * @param errorMessage - Error message (if failed)
   * @returns Updated attempt
   */
  async updateStatus(attemptId: string, status: string, errorMessage: string | null = null): Promise<FoodRecognitionAttempt> {
    const updateData: any = {
      status,
      processed_at: new Date().toISOString()
    };

    if (errorMessage) {
      updateData.error_message = errorMessage;
    }

    return await this.update(attemptId, updateData);
  }

  /**
   * Get recognition statistics for user
   * @param userId - User ID
   * @returns Recognition statistics
   */
  async getStatistics(userId: string): Promise<any> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('status, created_at')
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to get recognition statistics: ${error.message}`);
    }

    const stats = {
      total_attempts: data.length,
      successful: data.filter((attempt: any) => attempt.status === 'success').length,
      failed: data.filter((attempt: any) => attempt.status === 'failed').length,
      pending: data.filter((attempt: any) => attempt.status === 'pending').length,
      manual_review: data.filter((attempt: any) => attempt.status === 'manual_review').length,
      success_rate: '0.00'
    };

    stats.success_rate = stats.total_attempts > 0 ? 
      (stats.successful / stats.total_attempts * 100).toFixed(2) : '0.00';

    return stats;
  }

  /**
   * Delete old recognition attempts (cleanup)
   * @param daysOld - Delete attempts older than this many days
   * @returns Number of deleted attempts
   */
  async deleteOldAttempts(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .delete()
      .lt('created_at', cutoffDate.toISOString())
      .select('id');

    if (error) {
      throw new Error(`Failed to delete old recognition attempts: ${error.message}`);
    }

    return data ? data.length : 0;
  }
}

export default new FoodRecognitionAttemptModel();

