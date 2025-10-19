import userFoodLogModel from '../models/userFoodLog.model';
import foodItemModel from '../models/foodItem.model';
import { UserFoodLog, FoodItem } from '../types';

/**
 * Food Logging Service
 * Handles comprehensive food logging functionality with multiple input methods
 */

interface LogFoodRequest {
  method: 'text' | 'camera' | 'barcode' | 'voice';
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  data: any;
  quantity?: number;
  servingSize?: number;
}

interface SearchFoodRequest {
  query: string;
  limit?: number;
}

interface LogFoodResponse {
  foodLog: UserFoodLog;
  nutritionSummary: any;
  message: string;
}

class FoodLoggingService {
  /**
   * Log food using multiple input methods
   * @param userId - User ID
   * @param request - Log food request
   * @returns Log food response
   */
  async logFood(userId: string, request: LogFoodRequest): Promise<LogFoodResponse> {
    try {
      let foodItem: FoodItem | null = null;
      let quantity = request.quantity || 1;
      let servingSize = request.servingSize;

      // Process based on input method
      switch (request.method) {
        case 'text':
          foodItem = await this.processTextInput(request.data);
          break;
        case 'camera':
          foodItem = await this.processCameraInput(request.data);
          break;
        case 'barcode':
          foodItem = await this.processBarcodeInput(request.data);
          break;
        case 'voice':
          foodItem = await this.processVoiceInput(request.data);
          break;
        default:
          throw new Error('Invalid input method');
      }

      if (!foodItem) {
        throw new Error('Could not identify food item');
      }

      // Calculate nutritional values
      const nutrition = await this.calculateNutrition(foodItem, quantity, servingSize);

      // Create food log entry
      const foodLogData: Partial<UserFoodLog> = {
        user_id: userId,
        food_item_id: foodItem.id,
        meal_type: request.mealType,
        quantity: quantity,
        servings: quantity,
        logged_at: new Date().toISOString(),
        notes: request.data.notes || '',
        // Nutritional values
        calories: nutrition.calories,
        protein: nutrition.protein,
        carbs: nutrition.carbs,
        total_sugars: nutrition.total_sugars,
        added_sugars: nutrition.added_sugars,
        total_fat: nutrition.total_fat,
        saturated_fat: nutrition.saturated_fat,
        trans_fat: nutrition.trans_fat,
        sodium: nutrition.sodium,
        fiber: nutrition.fiber,
        // Color indicators for UI
        calories_color: nutrition.calories_color,
        saturated_fat_color: nutrition.saturated_fat_color,
        sodium_color: nutrition.sodium_color,
        added_sugars_color: nutrition.added_sugars_color
      };

      const foodLog = await userFoodLogModel.create(foodLogData);

      // Get nutritional summary for the day
      const today = new Date().toISOString().split('T')[0];
      const nutritionSummary = await userFoodLogModel.getNutritionalSummary(userId, today);

      return {
        foodLog,
        nutritionSummary,
        message: `${foodItem.name} logged successfully for ${request.mealType}`
      };
    } catch (error) {
      throw new Error(`Failed to log food: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Search for food items by text
   * @param request - Search request
   * @returns Array of food items
   */
  async searchFood(request: SearchFoodRequest): Promise<FoodItem[]> {
    try {
      const { query, limit = 10 } = request;
      
      // Search in food items database
      const foodItems = await foodItemModel.searchByName(query, limit);
      
      return foodItems;
    } catch (error) {
      throw new Error(`Failed to search food: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get food log for a specific date
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD format)
   * @returns Food logs grouped by meal type
   */
  async getFoodLog(userId: string, date: string): Promise<any> {
    try {
      const logsByMeal = await userFoodLogModel.getByMealType(userId, date);
      const nutritionSummary = await userFoodLogModel.getNutritionalSummary(userId, date);
      
      return {
        logsByMeal,
        nutritionSummary,
        date
      };
    } catch (error) {
      throw new Error(`Failed to get food log: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get nutritional dashboard data
   * @param userId - User ID
   * @param date - Date (YYYY-MM-DD format)
   * @returns Dashboard data
   */
  async getNutritionalDashboard(userId: string, date: string): Promise<any> {
    try {
      const logs = await userFoodLogModel.getByDate(userId, date);
      const summary = await userFoodLogModel.getNutritionalSummary(userId, date);
      
      // Calculate progress towards daily goals (these would typically come from user settings)
      const dailyGoals = {
        calories: 2000,
        protein: 150,
        carbs: 250,
        fat: 65,
        sodium: 2300,
        sugar: 50
      };

      const progress = {
        calories: {
          consumed: summary.total_calories,
          goal: dailyGoals.calories,
          percentage: Math.min((summary.total_calories / dailyGoals.calories) * 100, 100)
        },
        protein: {
          consumed: summary.total_protein,
          goal: dailyGoals.protein,
          percentage: Math.min((summary.total_protein / dailyGoals.protein) * 100, 100)
        },
        carbs: {
          consumed: summary.total_carbs,
          goal: dailyGoals.carbs,
          percentage: Math.min((summary.total_carbs / dailyGoals.carbs) * 100, 100)
        },
        fat: {
          consumed: summary.total_fat,
          goal: dailyGoals.fat,
          percentage: Math.min((summary.total_fat / dailyGoals.fat) * 100, 100)
        },
        sodium: {
          consumed: summary.total_sodium,
          goal: dailyGoals.sodium,
          percentage: Math.min((summary.total_sodium / dailyGoals.sodium) * 100, 100)
        },
        sugar: {
          consumed: summary.total_sugars,
          goal: dailyGoals.sugar,
          percentage: Math.min((summary.total_sugars / dailyGoals.sugar) * 100, 100)
        }
      };

      return {
        date,
        progress,
        mealBreakdown: summary.meal_count,
        colorSummary: summary.color_summary,
        recentLogs: logs.slice(-5) // Last 5 food logs
      };
    } catch (error) {
      throw new Error(`Failed to get nutritional dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete a food log entry
   * @param userId - User ID
   * @param logId - Food log ID
   * @returns Success message
   */
  async deleteFoodLog(userId: string, logId: string): Promise<{ message: string }> {
    try {
      await userFoodLogModel.delete(logId);
      return { message: 'Food log deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete food log: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Update a food log entry
   * @param userId - User ID
   * @param logId - Food log ID
   * @param updateData - Data to update
   * @returns Updated food log
   */
  async updateFoodLog(userId: string, logId: string, updateData: Partial<UserFoodLog>): Promise<UserFoodLog> {
    try {
      const updatedLog = await userFoodLogModel.update(logId, updateData);
      return updatedLog;
    } catch (error) {
      throw new Error(`Failed to update food log: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get popular food items
   * @param limit - Maximum number of results
   * @returns Array of popular food items
   */
  async getPopularFoods(limit: number = 20): Promise<FoodItem[]> {
    try {
      return await foodItemModel.getPopular(limit);
    } catch (error) {
      throw new Error(`Failed to get popular foods: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Private helper methods for different input methods

  private async processTextInput(data: any): Promise<FoodItem | null> {
    const { foodName, brand } = data;
    
    if (!foodName) {
      throw new Error('Food name is required for text input');
    }

    // Search for the food item
    const foodItems = await foodItemModel.searchByName(foodName, 5);
    
    if (foodItems.length === 0) {
      // Create a new food item if not found (in a real app, this might require admin approval)
      throw new Error('Food item not found. Please try a different name or use barcode scanning.');
    }

    // Return the first match (in a real app, you might want to let user choose)
    return foodItems[0];
  }

  private async processCameraInput(data: any): Promise<FoodItem | null> {
    const { imageUrl, imageData } = data;
    
    // In a real implementation, this would use image recognition AI
    // For now, return a placeholder
    throw new Error('Camera food recognition is not yet implemented. Please use text input or barcode scanning.');
  }

  private async processBarcodeInput(data: any): Promise<FoodItem | null> {
    const { barcode } = data;
    
    if (!barcode) {
      throw new Error('Barcode is required for barcode input');
    }

    const foodItem = await foodItemModel.findByBarcode(barcode);
    
    if (!foodItem) {
      throw new Error('Food item not found for this barcode. Please try manual entry.');
    }

    return foodItem;
  }

  private async processVoiceInput(data: any): Promise<FoodItem | null> {
    const { transcript } = data;
    
    if (!transcript) {
      throw new Error('Voice transcript is required for voice input');
    }

    // Process the voice transcript to extract food information
    // This would typically use NLP to extract food names and quantities
    return await this.processTextInput({ foodName: transcript });
  }

  private async calculateNutrition(foodItem: FoodItem, quantity: number, servingSize?: number): Promise<any> {
    try {
      // Calculate nutritional values based on quantity and serving size
      const baseNutrition = {
        calories: parseFloat(foodItem.calories?.toString() || '0'),
        protein: parseFloat(foodItem.protein?.toString() || '0'),
        carbs: parseFloat(foodItem.carbohydrates?.toString() || '0'),
        total_sugars: parseFloat(foodItem.sugar?.toString() || '0'),
        added_sugars: 0, // Would need to be calculated or stored separately
        total_fat: parseFloat(foodItem.fat?.toString() || '0'),
        saturated_fat: 0, // Would need to be stored in food item
        trans_fat: 0, // Would need to be stored in food item
        sodium: 0, // Would need to be stored in food item
        fiber: parseFloat(foodItem.fiber?.toString() || '0')
      };

      // Multiply by quantity
      const calculatedNutrition = Object.fromEntries(
        Object.entries(baseNutrition).map(([key, value]) => [key, value * quantity])
      );

      // Add color indicators (simplified logic)
      calculatedNutrition.calories_color = calculatedNutrition.calories > 500 ? 'red' : 
                                         calculatedNutrition.calories > 300 ? 'orange' : 'green';
      calculatedNutrition.saturated_fat_color = calculatedNutrition.saturated_fat > 10 ? 'red' : 
                                               calculatedNutrition.saturated_fat > 5 ? 'orange' : 'green';
      calculatedNutrition.sodium_color = calculatedNutrition.sodium > 800 ? 'red' : 
                                        calculatedNutrition.sodium > 400 ? 'orange' : 'green';
      calculatedNutrition.added_sugars_color = calculatedNutrition.added_sugars > 15 ? 'red' : 
                                              calculatedNutrition.added_sugars > 8 ? 'orange' : 'green';

      return calculatedNutrition;
    } catch (error) {
      throw new Error(`Failed to calculate nutrition: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export default new FoodLoggingService();
