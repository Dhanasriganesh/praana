import { supabaseAdmin } from '../config/database';
import { User } from '../types';

/**
 * User Model
 * Handles user registration, authentication, and profile management
 */

class UserModel {
  private tableName = 'users';

  /**
   * Create a new user
   * @param userData - User data
   * @returns Created user
   */
  async create(userData: Partial<User>): Promise<User> {
    // Use admin client to bypass RLS for user creation
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([userData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create user: ${error.message}`);
    }

    return data as User;
  }

  /**
   * Find user by email
   * @param email - User email
   * @returns User data or null
   */
  async findByEmail(email: string): Promise<User | null> {
    // Use admin client to bypass RLS for email lookup during login
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('email', email)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw new Error(`Failed to find user: ${error.message}`);
    }

    return data as User | null;
  }

  /**
   * Find user by ID
   * @param userId - User ID
   * @returns User data or null
   */
  async findById(userId: string): Promise<User | null> {
    // Use admin client to bypass RLS for finding user by ID
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to find user: ${error.message}`);
    }

    return data as User | null;
  }

  /**
   * Update user profile
   * @param userId - User ID
   * @param updateData - Data to update
   * @returns Updated user
   */
  async updateProfile(userId: string, updateData: Partial<User>): Promise<User> {
    // Use admin client to bypass RLS for updating user profile
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update(updateData)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update user: ${error.message}`);
    }

    return data as User;
  }

  /**
   * Update user password
   * @param userId - User ID
   * @param hashedPassword - New hashed password
   * @returns Updated user
   */
  async updatePassword(userId: string, hashedPassword: string): Promise<User> {
    // Use admin client to bypass RLS for updating password
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({ 
        password: hashedPassword,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update password: ${error.message}`);
    }

    return data as User;
  }

  /**
   * Delete user account
   * @param userId - User ID
   * @returns Success status
   */
  async delete(userId: string): Promise<boolean> {
    // Use admin client to bypass RLS for deleting user
    const { error } = await supabaseAdmin
      .from(this.tableName)
      .delete()
      .eq('id', userId);

    if (error) {
      throw new Error(`Failed to delete user: ${error.message}`);
    }

    return true;
  }

  /**
   * Check if email exists
   * @param email - Email to check
   * @returns True if exists
   */
  async emailExists(email: string): Promise<boolean> {
    // Use admin client to bypass RLS for email existence check
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('id')
      .eq('email', email)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to check email: ${error.message}`);
    }

    return !!data;
  }
}

export default new UserModel();

