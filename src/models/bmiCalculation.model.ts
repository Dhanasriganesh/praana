import { supabaseAdmin } from '../config/database';
import { BMICalculation } from '../types';

/**
 * BMI Calculation Model
 * Handles BMI calculation data operations
 */

interface BMICategory {
  min: number;
  max: number;
  label: string;
}

interface BMICategories {
  [key: string]: BMICategory;
}

interface BMICategoryInfo {
  category: string;
  label: string;
  min: number;
  max: number;
}

interface HealthyWeightRange {
  minKg: number;
  maxKg: number;
  minLbs: number;
  maxLbs: number;
}

interface ConvertedUnits {
  heightCm?: number;
  heightInches?: number;
  weightKg?: number;
  weightLbs?: number;
}

interface BMIStats {
  totalCalculations: number;
  latestBMI: any | null;
  bmiTrend: string | null;
  categoryDistribution: { [key: string]: number };
  averageBMI?: number;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

class BMICalculationModel {
  private tableName = 'bmi_calculations';
  private bmiCategories: BMICategories = {
    underweight: { min: 0, max: 18.4, label: 'Underweight' },
    normal: { min: 18.5, max: 24.9, label: 'Normal' },
    overweight: { min: 25.0, max: 29.9, label: 'Overweight' },
    obese_class_1: { min: 30.0, max: 34.9, label: 'Obese Class I' },
    obese_class_2: { min: 35.0, max: 39.9, label: 'Obese Class II' },
    obese_class_3: { min: 40.0, max: 999, label: 'Obese Class III' }
  };

  /**
   * Create a new BMI calculation record
   * @param bmiData - BMI calculation data
   * @returns Created BMI calculation
   */
  async create(bmiData: Partial<BMICalculation>): Promise<BMICalculation> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([bmiData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create BMI calculation: ${error.message}`);
    }

    return data as BMICalculation;
  }

  /**
   * Get BMI calculation history for a user
   * @param userId - User ID
   * @param limit - Number of records to return
   * @returns Array of BMI calculations
   */
  async findByUserId(userId: string, limit: number = 10): Promise<BMICalculation[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .order('calculation_date', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get BMI calculations: ${error.message}`);
    }

    return (data || []) as BMICalculation[];
  }

  /**
   * Get the latest BMI calculation for a user
   * @param userId - User ID
   * @returns Latest BMI calculation or null
   */
  async getLatestByUserId(userId: string): Promise<BMICalculation | null> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .order('calculation_date', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get latest BMI calculation: ${error.message}`);
    }

    return data as BMICalculation | null;
  }

  /**
   * Get BMI statistics for a user
   * @param userId - User ID
   * @returns BMI statistics
   */
  async getStatsByUserId(userId: string): Promise<BMIStats> {
    const { data: calculations, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('user_id', userId)
      .order('calculation_date', { ascending: false });

    if (error) {
      throw new Error(`Failed to get BMI statistics: ${error.message}`);
    }

    if (!calculations || calculations.length === 0) {
      return {
        totalCalculations: 0,
        latestBMI: null,
        bmiTrend: null,
        categoryDistribution: {}
      };
    }

    // Calculate statistics
    const totalCalculations = calculations.length;
    const latestBMI = calculations[0];
    
    // Calculate BMI trend
    let bmiTrend: string | null = null;
    if (calculations.length >= 2) {
      const currentBMI = parseFloat(calculations[0].bmi_value);
      const previousBMI = parseFloat(calculations[1].bmi_value);
      const difference = currentBMI - previousBMI;
      
      if (difference > 0.5) {
        bmiTrend = 'increasing';
      } else if (difference < -0.5) {
        bmiTrend = 'decreasing';
      } else {
        bmiTrend = 'stable';
      }
    }

    // Calculate category distribution
    const categoryDistribution: { [key: string]: number } = {};
    calculations.forEach(calc => {
      const category = calc.bmi_category;
      categoryDistribution[category] = (categoryDistribution[category] || 0) + 1;
    });

    return {
      totalCalculations,
      latestBMI,
      bmiTrend,
      categoryDistribution,
      averageBMI: calculations.reduce((sum: number, calc: any) => sum + parseFloat(calc.bmi_value), 0) / calculations.length
    };
  }

  /**
   * Calculate BMI value
   * @param weightKg - Weight in kilograms
   * @param heightM - Height in meters
   * @returns BMI value
   */
  calculateBMI(weightKg: number, heightM: number): number {
    return parseFloat((weightKg / (heightM * heightM)).toFixed(1));
  }

  /**
   * Get BMI category
   * @param bmiValue - BMI value
   * @returns BMI category information
   */
  getBMICategory(bmiValue: number): BMICategoryInfo {
    for (const [category, range] of Object.entries(this.bmiCategories)) {
      if (bmiValue >= range.min && bmiValue <= range.max) {
        return {
          category,
          label: range.label,
          min: range.min,
          max: range.max
        };
      }
    }
    
    // Fallback for extreme values
    return {
      category: bmiValue < 18.5 ? 'underweight' : 'obese_class_3',
      label: bmiValue < 18.5 ? 'Underweight' : 'Obese Class III',
      min: bmiValue < 18.5 ? 0 : 40,
      max: bmiValue < 18.5 ? 18.4 : 999
    };
  }

  /**
   * Calculate healthy weight range for a given height
   * @param heightM - Height in meters
   * @returns Healthy weight range in kg and lbs
   */
  calculateHealthyWeightRange(heightM: number): HealthyWeightRange {
    // Normal BMI range: 18.5 - 24.9
    const minBMI = 18.5;
    const maxBMI = 24.9;
    
    const minWeightKg = minBMI * (heightM * heightM);
    const maxWeightKg = maxBMI * (heightM * heightM);
    
    const minWeightLbs = minWeightKg * 2.20462;
    const maxWeightLbs = maxWeightKg * 2.20462;
    
    return {
      minKg: parseFloat(minWeightKg.toFixed(1)),
      maxKg: parseFloat(maxWeightKg.toFixed(1)),
      minLbs: parseFloat(minWeightLbs.toFixed(1)),
      maxLbs: parseFloat(maxWeightLbs.toFixed(1))
    };
  }

  /**
   * Convert units
   * @param conversionData - Conversion data
   * @returns Converted values
   */
  convertUnits(conversionData: Partial<ConvertedUnits>): ConvertedUnits {
    const { heightCm, heightInches, weightKg, weightLbs } = conversionData;
    
    let finalHeightCm = heightCm;
    let finalHeightInches = heightInches;
    let finalWeightKg = weightKg;
    let finalWeightLbs = weightLbs;
    
    // Convert height if needed
    if (heightCm && !heightInches) {
      finalHeightInches = parseFloat((heightCm / 2.54).toFixed(1));
    } else if (heightInches && !heightCm) {
      finalHeightCm = parseFloat((heightInches * 2.54).toFixed(1));
    }
    
    // Convert weight if needed
    if (weightKg && !weightLbs) {
      finalWeightLbs = parseFloat((weightKg * 2.20462).toFixed(1));
    } else if (weightLbs && !weightKg) {
      finalWeightKg = parseFloat((weightLbs / 2.20462).toFixed(1));
    }
    
    return {
      heightCm: finalHeightCm,
      heightInches: finalHeightInches,
      weightKg: finalWeightKg,
      weightLbs: finalWeightLbs
    };
  }

  /**
   * Generate BMI description
   * @param bmiValue - BMI value
   * @param category - BMI category
   * @returns Description text
   */
  generateDescription(bmiValue: number, category: string): string {
    const descriptions: { [key: string]: string } = {
      underweight: `Your BMI is ${bmiValue}, which falls in the underweight range. Consider consulting with a healthcare professional about healthy weight gain strategies.`,
      normal: `Your BMI is ${bmiValue}, which falls within the healthy range. This means your weight is appropriate for your height, supporting overall well-being and reducing health risks.`,
      overweight: `Your BMI is ${bmiValue}, which falls in the overweight range. Consider adopting healthy lifestyle habits including balanced nutrition and regular physical activity.`,
      obese_class_1: `Your BMI is ${bmiValue}, which falls in the obese class I range. It's recommended to consult with a healthcare professional about weight management strategies.`,
      obese_class_2: `Your BMI is ${bmiValue}, which falls in the obese class II range. Professional medical guidance is strongly recommended for weight management.`,
      obese_class_3: `Your BMI is ${bmiValue}, which falls in the obese class III range. Please consult with a healthcare professional for comprehensive weight management support.`
    };
    
    return descriptions[category] || descriptions.normal;
  }

  /**
   * Validate BMI calculation input
   * @param inputData - Input data to validate
   * @returns Validation result
   */
  validateInput(inputData: any): ValidationResult {
    const errors: string[] = [];

    // Validate gender
    if (!inputData.gender || !['male', 'female'].includes(inputData.gender.toLowerCase())) {
      errors.push('Gender must be male or female');
    }

    // Validate age
    if (!inputData.age || typeof inputData.age !== 'number' || inputData.age < 1 || inputData.age > 120) {
      errors.push('Age must be between 1 and 120');
    }

    // Validate height
    if (!inputData.heightCm && !inputData.heightInches) {
      errors.push('Height is required (in cm or inches)');
    }

    if (inputData.heightCm && (typeof inputData.heightCm !== 'number' || inputData.heightCm <= 0 || inputData.heightCm > 300)) {
      errors.push('Height in cm must be between 1 and 300');
    }

    if (inputData.heightInches && (typeof inputData.heightInches !== 'number' || inputData.heightInches <= 0 || inputData.heightInches > 120)) {
      errors.push('Height in inches must be between 1 and 120');
    }

    // Validate weight
    if (!inputData.weightKg && !inputData.weightLbs) {
      errors.push('Weight is required (in kg or lbs)');
    }

    if (inputData.weightKg && (typeof inputData.weightKg !== 'number' || inputData.weightKg <= 0 || inputData.weightKg > 500)) {
      errors.push('Weight in kg must be between 1 and 500');
    }

    if (inputData.weightLbs && (typeof inputData.weightLbs !== 'number' || inputData.weightLbs <= 0 || inputData.weightLbs > 1100)) {
      errors.push('Weight in lbs must be between 1 and 1100');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default new BMICalculationModel();








