import bmiCalculationModel from '../models/bmiCalculation.model';

/**
 * BMI Calculation Service
 * Handles BMI calculation business logic
 */

class BMICalculationService {
  /**
   * Calculate BMI and create record
   * @param userId - User ID
   * @param inputData - BMI input data
   * @returns BMI calculation result
   */
  async calculateBMI(userId: string, inputData: any): Promise<any> {
    try {
      // Validate input data
      const validation = bmiCalculationModel.validateInput(inputData);
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
      }

      // Convert units to ensure we have both metric and imperial values
      const convertedData = bmiCalculationModel.convertUnits(inputData);
      
      // Calculate BMI
      const heightM = convertedData.heightCm! / 100; // Convert cm to meters
      const bmiValue = bmiCalculationModel.calculateBMI(convertedData.weightKg!, heightM);
      
      // Get BMI category
      const bmiCategory = bmiCalculationModel.getBMICategory(bmiValue);
      
      // Calculate healthy weight range
      const healthyWeightRange = bmiCalculationModel.calculateHealthyWeightRange(heightM);
      
      // Generate description
      const description = bmiCalculationModel.generateDescription(bmiValue, bmiCategory.category);
      
      // Prepare data for database storage
      const bmiRecord: any = {
        user_id: userId,
        gender: inputData.gender.toLowerCase(),
        age: inputData.age,
        height_cm: convertedData.heightCm,
        height_inches: convertedData.heightInches,
        weight_kg: convertedData.weightKg,
        weight_lbs: convertedData.weightLbs,
        bmi_value: bmiValue,
        bmi_category: bmiCategory.category,
        healthy_weight_min_kg: healthyWeightRange.minKg,
        healthy_weight_max_kg: healthyWeightRange.maxKg,
        healthy_weight_min_lbs: healthyWeightRange.minLbs,
        healthy_weight_max_lbs: healthyWeightRange.maxLbs,
        calculation_date: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Save to database
      const savedRecord = await bmiCalculationModel.create(bmiRecord);

      // Prepare response data
      const result = {
        bmi: bmiValue,
        category: bmiCategory.label,
        categoryKey: bmiCategory.category,
        description,
        healthyWeightRange: {
          kg: `${healthyWeightRange.minKg}kg to ${healthyWeightRange.maxKg}kg`,
          lbs: `${healthyWeightRange.minLbs}lbs to ${healthyWeightRange.maxLbs}lbs`
        },
        inputs: {
          gender: inputData.gender,
          age: inputData.age,
          height: {
            cm: convertedData.heightCm,
            inches: convertedData.heightInches
          },
          weight: {
            kg: convertedData.weightKg,
            lbs: convertedData.weightLbs
          }
        },
        recordId: savedRecord.id,
        calculationDate: savedRecord.created_at
      };

      return {
        success: true,
        message: 'BMI calculated successfully',
        data: result
      };
    } catch (error: any) {
      throw new Error(`Failed to calculate BMI: ${error.message}`);
    }
  }

  /**
   * Get user's BMI calculation history
   * @param userId - User ID
   * @param limit - Number of records to return
   * @returns BMI history
   */
  async getBMIHistory(userId: string, limit: number = 10): Promise<any> {
    try {
      const calculations = await bmiCalculationModel.findByUserId(userId, limit);
      
      const formattedHistory = calculations.map((calc: any) => ({
        id: calc.id,
        bmi: parseFloat(calc.bmi_value),
        category: calc.bmi_category,
        categoryLabel: bmiCalculationModel.getBMICategory(parseFloat(calc.bmi_value)).label,
        description: bmiCalculationModel.generateDescription(parseFloat(calc.bmi_value), calc.bmi_category),
        healthyWeightRange: {
          kg: `${calc.healthy_weight_min_kg}kg to ${calc.healthy_weight_max_kg}kg`,
          lbs: `${calc.healthy_weight_min_lbs}lbs to ${calc.healthy_weight_max_lbs}lbs`
        },
        inputs: {
          gender: calc.gender,
          age: calc.age,
          height: {
            cm: calc.height_cm,
            inches: calc.height_inches
          },
          weight: {
            kg: calc.weight_kg,
            lbs: calc.weight_lbs
          }
        },
        calculationDate: calc.calculation_date,
        createdAt: calc.created_at
      }));

      return {
        success: true,
        message: 'BMI history retrieved successfully',
        data: {
          history: formattedHistory,
          total: calculations.length
        }
      };
    } catch (error: any) {
      throw new Error(`Failed to get BMI history: ${error.message}`);
    }
  }

  /**
   * Get user's latest BMI calculation
   * @param userId - User ID
   * @returns Latest BMI calculation
   */
  async getLatestBMI(userId: string): Promise<any> {
    try {
      const latestCalculation = await bmiCalculationModel.getLatestByUserId(userId);
      
      if (!latestCalculation) {
        return {
          success: true,
          message: 'No BMI calculations found',
          data: null
        };
      }

      const bmiValue = latestCalculation.bmi_value;
      const formattedResult = {
        bmi: bmiValue,
        category: latestCalculation.bmi_category,
        categoryLabel: bmiCalculationModel.getBMICategory(bmiValue).label,
        description: bmiCalculationModel.generateDescription(bmiValue, latestCalculation.bmi_category),
        healthyWeightRange: {
          kg: `${latestCalculation.healthy_weight_min_kg}kg to ${latestCalculation.healthy_weight_max_kg}kg`,
          lbs: `${latestCalculation.healthy_weight_min_lbs}lbs to ${latestCalculation.healthy_weight_max_lbs}lbs`
        },
        inputs: {
          gender: latestCalculation.gender,
          age: latestCalculation.age,
          height: {
            cm: latestCalculation.height_cm,
            inches: latestCalculation.height_inches
          },
          weight: {
            kg: latestCalculation.weight_kg,
            lbs: latestCalculation.weight_lbs
          }
        },
        calculationDate: latestCalculation.calculation_date,
        createdAt: latestCalculation.created_at
      };

      return {
        success: true,
        message: 'Latest BMI calculation retrieved successfully',
        data: formattedResult
      };
    } catch (error: any) {
      throw new Error(`Failed to get latest BMI: ${error.message}`);
    }
  }

  /**
   * Get BMI statistics for a user
   * @param userId - User ID
   * @returns BMI statistics
   */
  async getBMIStats(userId: string): Promise<any> {
    try {
      const stats = await bmiCalculationModel.getStatsByUserId(userId);
      
      // Format category distribution
      const formattedCategoryDistribution: any = {};
      Object.entries(stats.categoryDistribution || {}).forEach(([category, count]: [string, any]) => {
        const categoryInfo = bmiCalculationModel.getBMICategory(0);
        formattedCategoryDistribution[category] = {
          label: categoryInfo.label,
          count,
          percentage: stats.totalCalculations > 0 ? Math.round((count / stats.totalCalculations) * 100) : 0
        };
      });

      const formattedStats = {
        totalCalculations: stats.totalCalculations,
        latestBMI: stats.latestBMI ? {
          bmi: parseFloat(stats.latestBMI.bmi_value),
          category: stats.latestBMI.bmi_category,
          categoryLabel: bmiCalculationModel.getBMICategory(parseFloat(stats.latestBMI.bmi_value)).label,
          calculationDate: stats.latestBMI.calculation_date
        } : null,
        bmiTrend: stats.bmiTrend,
        averageBMI: stats.averageBMI ? parseFloat(stats.averageBMI.toFixed(1)) : null,
        categoryDistribution: formattedCategoryDistribution
      };

      return {
        success: true,
        message: 'BMI statistics retrieved successfully',
        data: formattedStats
      };
    } catch (error: any) {
      throw new Error(`Failed to get BMI statistics: ${error.message}`);
    }
  }

  /**
   * Parse BMI input data from request
   * @param requestData - Request data
   * @returns Parsed input data
   */
  parseInputData(requestData: any): any {
    const {
      gender,
      age,
      heightCm,
      heightInches,
      weightKg,
      weightLbs
    } = requestData;

    // Validate required fields
    if (!gender || !age) {
      throw new Error('Gender and age are required');
    }

    if (!heightCm && !heightInches) {
      throw new Error('Height is required (in cm or inches)');
    }

    if (!weightKg && !weightLbs) {
      throw new Error('Weight is required (in kg or lbs)');
    }

    return {
      gender: gender.toLowerCase(),
      age: parseInt(age),
      heightCm: heightCm ? parseFloat(heightCm) : null,
      heightInches: heightInches ? parseFloat(heightInches) : null,
      weightKg: weightKg ? parseFloat(weightKg) : null,
      weightLbs: weightLbs ? parseFloat(weightLbs) : null
    };
  }

  /**
   * Get BMI categories information
   * @returns BMI categories
   */
  getBMICategories(): any {
    const categories: any[] = [];
    
    Object.entries((bmiCalculationModel as any).bmiCategories).forEach(([key, info]: [string, any]) => {
      categories.push({
        key,
        label: info.label,
        range: `${info.min}-${info.max}`,
        description: this.getCategoryDescription(key)
      });
    });

    return {
      success: true,
      message: 'BMI categories retrieved successfully',
      data: categories
    };
  }

  /**
   * Get category description
   * @param category - Category key
   * @returns Category description
   */
  getCategoryDescription(category: string): string {
    const descriptions: { [key: string]: string } = {
      underweight: 'BMI below 18.5 - May indicate undernutrition or other health issues',
      normal: 'BMI between 18.5-24.9 - Healthy weight range',
      overweight: 'BMI between 25.0-29.9 - Above healthy weight range',
      obese_class_1: 'BMI between 30.0-34.9 - Class I obesity',
      obese_class_2: 'BMI between 35.0-39.9 - Class II obesity',
      obese_class_3: 'BMI 40.0 and above - Class III obesity'
    };
    
    return descriptions[category] || 'Unknown category';
  }
}

export default new BMICalculationService();

