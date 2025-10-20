import { supabaseAdmin } from '../config/database';
import { PasswordResetToken } from '../types';

/**
 * Password Reset Model
 * Handles password reset tokens and validation
 */

class PasswordResetModel {
  private tableName = 'password_reset_tokens';

  /**
   * Create a password reset token
   * @param tokenData - Token data
   * @returns Created token record
   */
  async create(tokenData: Partial<PasswordResetToken>): Promise<PasswordResetToken> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([tokenData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create password reset token: ${error.message}`);
    }

    return data as PasswordResetToken;
  }

  /**
   * Find valid token by token string
   * @param token - Reset token
   * @returns Token data or null
   */
  async findByToken(token: string): Promise<PasswordResetToken | null> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('token', token)
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to find token: ${error.message}`);
    }

    return data as PasswordResetToken | null;
  }

  /**
   * Mark token as used
   * @param token - Reset token
   * @returns Updated token record
   */
  async markAsUsed(token: string): Promise<PasswordResetToken> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        used: true,
        used_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('token', token)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to mark token as used: ${error.message}`);
    }

    return data as PasswordResetToken;
  }

  /**
   * Delete expired tokens for a user
   * @param userId - User ID
   * @returns Success status
   */
  async deleteExpiredTokens(userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from(this.tableName)
      .delete()
      .eq('user_id', userId)
      .or('used.eq.true,expires_at.lt.' + new Date().toISOString());

    if (error) {
      throw new Error(`Failed to delete expired tokens: ${error.message}`);
    }

    return true;
  }

  /**
   * Get all tokens for a user (for cleanup)
   * @param userId - User ID
   * @returns Array of tokens
   */
  async findByUserId(userId: string): Promise<PasswordResetToken[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to find tokens for user: ${error.message}`);
    }

    return (data || []) as PasswordResetToken[];
  }
}

export default new PasswordResetModel();








