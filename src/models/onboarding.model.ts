import { supabaseAdmin } from '../config/database';
import { OnboardingData } from '../types';

/**
 * Onboarding Model
 * Handles user onboarding data collection and storage
 */

interface OnboardingProgress {
  current_step: number;
  completed_steps: number;
  total_steps: number;
  progress_percentage: number;
  onboarding_completed: boolean;
  data?: any;
}

class OnboardingModel {
  private tableName = 'user_onboarding';

  /**
   * Create onboarding record
   * @param onboardingData - Onboarding data
   * @returns Created onboarding record
   */
  async create(onboardingData: Partial<OnboardingData>): Promise<OnboardingData> {
    // Use admin client to bypass RLS for onboarding creation
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([onboardingData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create onboarding record: ${error.message}`);
    }

    return data as OnboardingData;
  }

  /**
   * Find onboarding data by user ID
   * @param userId - User ID
   * @returns Onboarding data or null
   */
  async findByUserId(userId: string): Promise<OnboardingData | null> {
    // Use admin client to bypass RLS for finding onboarding data
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to find onboarding data: ${error.message}`);
    }

    return data as OnboardingData | null;
  }

  /**
   * Update onboarding data
   * @param userId - User ID
   * @param updateData - Data to update
   * @returns Updated onboarding data
   */
  async update(userId: string, updateData: Partial<OnboardingData>): Promise<OnboardingData> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update onboarding data: ${error.message}`);
    }

    return data as OnboardingData;
  }

  /**
   * Update specific onboarding step
   * @param userId - User ID
   * @param step - Step number (1-11)
   * @param stepData - Step data
   * @returns Updated onboarding data
   */
  async updateStep(userId: string, step: number, stepData: any): Promise<OnboardingData> {
    // First check if onboarding record exists
    const existingRecord = await this.findByUserId(userId);
    
    const updateData: any = {
      [`step_${step}_completed`]: true,
      [`step_${step}_data`]: stepData,
      [`step_${step}_completed_at`]: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // If this is the last step, mark onboarding as complete
    if (step === 11) {
      updateData.onboarding_completed = true;
      updateData.completed_at = new Date().toISOString();
    }

    let result: OnboardingData;

    if (existingRecord) {
      // Update existing record
      const { data, error } = await supabaseAdmin
        .from(this.tableName)
        .update(updateData)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update step ${step}: ${error.message}`);
      }

      result = data as OnboardingData;
    } else {
      // Create new record with this step data
      const createData: any = {
        user_id: userId,
        ...updateData,
        created_at: new Date().toISOString()
      };

      const { data, error } = await supabaseAdmin
        .from(this.tableName)
        .insert([createData])
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create onboarding record for step ${step}: ${error.message}`);
      }

      result = data as OnboardingData;
    }

    return result;
  }

  /**
   * Get onboarding progress
   * @param userId - User ID
   * @returns Progress data
   */
  async getProgress(userId: string): Promise<OnboardingProgress> {
    // Use admin client to bypass RLS for getting progress
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get progress: ${error.message}`);
    }

    if (!data) {
      return {
        current_step: 1,
        completed_steps: 0,
        total_steps: 11,
        progress_percentage: 0,
        onboarding_completed: false
      };
    }

    // Calculate progress
    let completedSteps = 0;
    for (let i = 1; i <= 11; i++) {
      if (data[`step_${i}_completed`]) {
        completedSteps++;
      }
    }

    return {
      current_step: Math.min(completedSteps + 1, 11),
      completed_steps: completedSteps,
      total_steps: 11,
      progress_percentage: Math.round((completedSteps / 11) * 100),
      onboarding_completed: data.onboarding_completed || false,
      data: data
    };
  }

  /**
   * Mark onboarding as completed
   * @param userId - User ID
   * @returns Updated onboarding data
   */
  async markCompleted(userId: string): Promise<OnboardingData> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        onboarding_completed: true,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to mark onboarding complete: ${error.message}`);
    }

    return data as OnboardingData;
  }

  /**
   * Reset onboarding progress
   * @param userId - User ID
   * @returns Reset onboarding data
   */
  async reset(userId: string): Promise<OnboardingData> {
    const resetData: any = {
      onboarding_completed: false,
      completed_at: null,
      updated_at: new Date().toISOString()
    };

    // Reset all step data
    for (let i = 1; i <= 11; i++) {
      resetData[`step_${i}_completed`] = false;
      resetData[`step_${i}_data`] = null;
      resetData[`step_${i}_completed_at`] = null;
    }

    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update(resetData)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to reset onboarding: ${error.message}`);
    }

    return data as OnboardingData;
  }
}

export default new OnboardingModel();

