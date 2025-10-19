import onboardingModel from '../models/onboarding.model';
import userModel from '../models/user.model';

/**
 * Onboarding Service
 * Handles onboarding flow logic and data validation
 */

class OnboardingService {
  /**
   * Get onboarding progress
   * @param userId - User ID
   * @returns Progress data
   */
  async getProgress(userId: string): Promise<any> {
    return await onboardingModel.getProgress(userId);
  }

  /**
   * Submit onboarding step
   * @param userId - User ID
   * @param step - Step number (1-11)
   * @param stepData - Step data
   * @returns Updated progress
   */
  async submitStep(userId: string, step: number, stepData: any): Promise<any> {
    // Validate step number
    if (step < 1 || step > 11) {
      throw new Error('Invalid step number. Must be between 1 and 11.');
    }

    // Validate and process step data
    const processedData = await this.validateStepData(step, stepData);

    // Update step
    await onboardingModel.updateStep(userId, step, processedData);

    // Get updated progress
    const progress = await onboardingModel.getProgress(userId);

    // If this was the last step, update user profile with final data
    if (step === 11) {
      await this.finalizeOnboarding(userId, progress.data);
    }

    return progress;
  }

  /**
   * Validate step data based on step number
   * @param step - Step number
   * @param stepData - Raw step data
   * @returns Validated and processed data
   */
  async validateStepData(step: number, stepData: any): Promise<any> {
    switch (step) {
      case 1: // Email & Password (handled in auth service)
        throw new Error('Step 1 is handled by registration endpoint');

      case 2: // Name
        if (!stepData.name || typeof stepData.name !== 'string' || stepData.name.trim().length < 2) {
          throw new Error('Name must be at least 2 characters long');
        }
        return { name: stepData.name.trim() };

      case 3: // Age
        const age = parseInt(stepData.age);
        if (isNaN(age) || age < 13 || age > 120) {
          throw new Error('Age must be between 13 and 120');
        }
        return { age };

      case 4: // Gender
        const validGenders = ['male', 'female', 'other'];
        if (!validGenders.includes(stepData.gender)) {
          throw new Error('Gender must be male, female, or other');
        }
        return { gender: stepData.gender };

      case 5: // Fitness Goal
        const validGoals = ['build_muscle', 'lose_weight', 'boost_stamina', 'eat_healthier', 'wellness_focus'];
        if (!validGoals.includes(stepData.fitness_goal)) {
          throw new Error('Invalid fitness goal selected');
        }
        return { fitness_goal: stepData.fitness_goal };

      case 6: // Workout Frequency
        const validFrequencies = ['rarely', '1-2_times_week', '3-4_times_week', '5_plus_times_week'];
        if (!validFrequencies.includes(stepData.workout_frequency)) {
          throw new Error('Invalid workout frequency selected');
        }
        return { workout_frequency: stepData.workout_frequency };

      case 7: // Other Goals
        const validOtherGoals = ['drink_more_water', 'improve_sleep', 'be_more_consistent', 'reduce_stress'];
        if (!Array.isArray(stepData.other_goals)) {
          throw new Error('Other goals must be an array');
        }
        
        const invalidGoals = stepData.other_goals.filter((goal: string) => !validOtherGoals.includes(goal));
        if (invalidGoals.length > 0) {
          throw new Error(`Invalid goals selected: ${invalidGoals.join(', ')}`);
        }
        
        return { other_goals: stepData.other_goals };

      case 8: // Height
        const heightFeet = parseInt(stepData.height_feet);
        const heightInches = parseInt(stepData.height_inches);
        
        if (isNaN(heightFeet) || heightFeet < 3 || heightFeet > 8) {
          throw new Error('Height feet must be between 3 and 8');
        }
        if (isNaN(heightInches) || heightInches < 0 || heightInches > 11) {
          throw new Error('Height inches must be between 0 and 11');
        }
        
        // Convert to total inches for BMI calculation
        const totalInches = (heightFeet * 12) + heightInches;
        const heightCm = Math.round(totalInches * 2.54);
        
        return { 
          height_feet: heightFeet,
          height_inches: heightInches,
          height_total_inches: totalInches,
          height_cm: heightCm
        };

      case 9: // Current Weight
        const currentWeight = parseFloat(stepData.current_weight);
        const weightUnit = stepData.weight_unit || 'kg';
        
        if (isNaN(currentWeight) || currentWeight <= 0 || currentWeight > 500) {
          throw new Error('Current weight must be between 1 and 500');
        }
        
        // Convert to kg for BMI calculation
        let weightKg = currentWeight;
        if (weightUnit === 'lbs') {
          weightKg = currentWeight * 0.453592;
        }
        
        return { 
          current_weight: Math.round(weightKg * 100) / 100, // Round to 2 decimal places
          current_weight_unit: weightUnit,
          current_weight_kg: Math.round(weightKg * 100) / 100
        };

      case 10: // Goal Weight
        const goalWeight = parseFloat(stepData.goal_weight);
        const goalWeightUnit = stepData.goal_weight_unit || 'kg';
        
        if (isNaN(goalWeight) || goalWeight <= 0 || goalWeight > 500) {
          throw new Error('Goal weight must be between 1 and 500');
        }
        
        // Convert to kg for calculations
        let goalWeightKg = goalWeight;
        if (goalWeightUnit === 'lbs') {
          goalWeightKg = goalWeight * 0.453592;
        }
        
        return { 
          goal_weight: Math.round(goalWeightKg * 100) / 100,
          goal_weight_unit: goalWeightUnit,
          goal_weight_kg: Math.round(goalWeightKg * 100) / 100
        };

      case 11: // Goal Pace
        const validPaces = ['slow_steady', 'balanced_pace', 'lets_go', 'not_sure'];
        if (!validPaces.includes(stepData.goal_pace)) {
          throw new Error('Invalid goal pace selected');
        }
        return { goal_pace: stepData.goal_pace };

      default:
        throw new Error(`Invalid step number: ${step}`);
    }
  }

  /**
   * Finalize onboarding and update user profile
   * @param userId - User ID
   * @param onboardingData - Complete onboarding data
   * @returns Finalized result
   */
  async finalizeOnboarding(userId: string, onboardingData: any): Promise<any> {
    // Calculate BMI
    let bmi: number | null = null;
    if (onboardingData.step_8_data && onboardingData.step_9_data) {
      const heightM = onboardingData.step_8_data.height_cm / 100;
      const weightKg = onboardingData.step_9_data.current_weight_kg;
      bmi = Math.round((weightKg / (heightM * heightM)) * 100) / 100;
    }

    // Prepare user profile updates
    const profileUpdates: any = {
      name: onboardingData.step_2_data?.name,
      age: onboardingData.step_3_data?.age,
      gender: onboardingData.step_4_data?.gender,
      height_feet: onboardingData.step_8_data?.height_feet,
      height_inches: onboardingData.step_8_data?.height_inches,
      height_cm: onboardingData.step_8_data?.height_cm,
      current_weight_kg: onboardingData.step_9_data?.current_weight_kg,
      current_weight_unit: onboardingData.step_9_data?.current_weight_unit,
      goal_weight_kg: onboardingData.step_10_data?.goal_weight_kg,
      goal_weight_unit: onboardingData.step_10_data?.goal_weight_unit,
      current_bmi: bmi,
      onboarding_completed: true,
      onboarding_completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Update user profile
    await userModel.updateProfile(userId, profileUpdates);

    // Mark onboarding as completed
    await onboardingModel.markCompleted(userId);

    return {
      message: 'Onboarding completed successfully',
      bmi: bmi,
      profile_updated: true
    };
  }

  /**
   * Get onboarding data for user
   * @param userId - User ID
   * @returns Onboarding data
   */
  async getOnboardingData(userId: string): Promise<any> {
    return await onboardingModel.findByUserId(userId);
  }

  /**
   * Reset onboarding progress
   * @param userId - User ID
   * @returns Reset result
   */
  async resetOnboarding(userId: string): Promise<{ message: string }> {
    await onboardingModel.reset(userId);
    
    // Reset user profile fields
    const resetFields: any = {
      age: null,
      gender: null,
      height_feet: null,
      height_inches: null,
      height_cm: null,
      current_weight_kg: null,
      current_weight_unit: null,
      goal_weight_kg: null,
      goal_weight_unit: null,
      current_bmi: null,
      onboarding_completed: false,
      onboarding_completed_at: null,
      updated_at: new Date().toISOString()
    };

    await userModel.updateProfile(userId, resetFields);

    return {
      message: 'Onboarding progress reset successfully'
    };
  }
}

export default new OnboardingService();







