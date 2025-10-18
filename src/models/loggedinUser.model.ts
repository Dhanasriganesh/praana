import { supabaseAdmin } from '../config/database';
import { LoggedInUser } from '../types';

/**
 * Logged In Users Model
 * Handles tracking of successful user logins
 */

class LoggedInUserModel {
  private tableName = 'loggedin_users';

  /**
   * Create a login record
   * @param loginData - Login data
   * @returns Created login record
   */
  async create(loginData: Partial<LoggedInUser>): Promise<LoggedInUser> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([loginData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create login record: ${error.message}`);
    }

    return data as LoggedInUser;
  }

  /**
   * Get all active login sessions
   * @returns Array of active login sessions
   */
  async getActiveLogins(): Promise<any[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select(`
        *,
        users:user_id (
          id,
          email,
          name,
          role,
          is_active
        )
      `)
      .eq('is_active', true)
      .order('login_time', { ascending: false });

    if (error) {
      throw new Error(`Failed to get active logins: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get login history for a specific user
   * @param userId - User ID
   * @param limit - Number of records to return
   * @returns Array of login records
   */
  async getUserLoginHistory(userId: string, limit: number = 10): Promise<LoggedInUser[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .order('login_time', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get user login history: ${error.message}`);
    }

    return (data || []) as LoggedInUser[];
  }

  /**
   * Update login session (logout)
   * @param loginId - Login record ID
   * @param updateData - Data to update
   * @returns Updated login record
   */
  async update(loginId: string, updateData: Partial<LoggedInUser>): Promise<LoggedInUser> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', loginId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update login record: ${error.message}`);
    }

    return data as LoggedInUser;
  }

  /**
   * Mark user as logged out
   * @param userId - User ID
   * @returns Success status
   */
  async logoutUser(userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        is_active: false,
        logout_time: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('is_active', true);

    if (error) {
      throw new Error(`Failed to logout user: ${error.message}`);
    }

    return true;
  }

  /**
   * Get login statistics
   * @returns Login statistics
   */
  async getLoginStats(): Promise<any> {
    const { data: totalLogins, error: totalError } = await supabaseAdmin
      .from(this.tableName)
      .select('id', { count: 'exact' });

    if (totalError) {
      throw new Error(`Failed to get total logins: ${totalError.message}`);
    }

    const { data: activeLogins, error: activeError } = await supabaseAdmin
      .from(this.tableName)
      .select('id', { count: 'exact' })
      .eq('is_active', true);

    if (activeError) {
      throw new Error(`Failed to get active logins: ${activeError.message}`);
    }

    const { data: todayLogins, error: todayError } = await supabaseAdmin
      .from(this.tableName)
      .select('id', { count: 'exact' })
      .gte('login_time', new Date().toISOString().split('T')[0]);

    if (todayError) {
      throw new Error(`Failed to get today's logins: ${todayError.message}`);
    }

    return {
      totalLogins: totalLogins?.length || 0,
      activeLogins: activeLogins?.length || 0,
      todayLogins: todayLogins?.length || 0
    };
  }

  /**
   * Clean up old login records
   * @param daysOld - Number of days old to clean up
   * @returns Number of records deleted
   */
  async cleanupOldLogins(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .delete()
      .lt('login_time', cutoffDate.toISOString())
      .select('id');

    if (error) {
      throw new Error(`Failed to cleanup old logins: ${error.message}`);
    }

    return data?.length || 0;
  }
}

export default new LoggedInUserModel();

