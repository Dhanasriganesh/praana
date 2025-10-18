import { supabaseAdmin } from '../config/database';
import { FoodItem } from '../types';

/**
 * Food Item Model
 * Handles food item data and nutritional information
 */

class FoodItemModel {
  private tableName = 'food_items';

  /**
   * Create a new food item
   * @param foodData - Food item data
   * @returns Created food item
   */
  async create(foodData: Partial<FoodItem>): Promise<FoodItem> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .insert([{
        ...foodData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create food item: ${error.message}`);
    }

    return data as FoodItem;
  }

  /**
   * Find food item by ID
   * @param foodId - Food item ID
   * @returns Food item data or null
   */
  async findById(foodId: string): Promise<FoodItem | null> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('id', foodId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to find food item: ${error.message}`);
    }

    return data as FoodItem | null;
  }

  /**
   * Search food items by name
   * @param name - Food name to search
   * @param limit - Maximum number of results
   * @returns Array of food items
   */
  async searchByName(name: string, limit: number = 10): Promise<FoodItem[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .ilike('name', `%${name}%`)
      .order('is_verified', { ascending: false })
      .order('name')
      .limit(limit);

    if (error) {
      throw new Error(`Failed to search food items: ${error.message}`);
    }

    return (data || []) as FoodItem[];
  }

  /**
   * Find food item by barcode
   * @param barcode - Barcode
   * @returns Food item data or null
   */
  async findByBarcode(barcode: string): Promise<FoodItem | null> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('barcode', barcode)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to find food item by barcode: ${error.message}`);
    }

    return data as FoodItem | null;
  }

  /**
   * Get food items by category
   * @param category - Food category
   * @param limit - Maximum number of results
   * @returns Array of food items
   */
  async findByCategory(category: string, limit: number = 20): Promise<FoodItem[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('category', category)
      .order('is_verified', { ascending: false })
      .order('name')
      .limit(limit);

    if (error) {
      throw new Error(`Failed to find food items by category: ${error.message}`);
    }

    return (data || []) as FoodItem[];
  }

  /**
   * Update food item
   * @param foodId - Food item ID
   * @param updateData - Data to update
   * @returns Updated food item
   */
  async update(foodId: string, updateData: Partial<FoodItem>): Promise<FoodItem> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', foodId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update food item: ${error.message}`);
    }

    return data as FoodItem;
  }

  /**
   * Get popular food items
   * @param limit - Maximum number of results
   * @returns Array of popular food items
   */
  async getPopular(limit: number = 20): Promise<FoodItem[]> {
    const { data, error } = await supabaseAdmin
      .from(this.tableName)
      .select('*')
      .eq('is_verified', true)
      .order('name')
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get popular food items: ${error.message}`);
    }

    return (data || []) as FoodItem[];
  }

  /**
   * Calculate nutritional values for a given quantity
   * @param foodId - Food item ID
   * @param quantity - Quantity of servings
   * @param servingSizeG - Serving size in grams (optional)
   * @returns Calculated nutritional values
   */
  async calculateNutrition(foodId: string, quantity: number, servingSizeG: number | null = null): Promise<any> {
    const { data, error } = await supabaseAdmin.rpc('calculate_food_log_nutrition', {
      food_item_id: foodId,
      quantity: quantity,
      serving_size_g: servingSizeG
    });

    if (error) {
      throw new Error(`Failed to calculate nutrition: ${error.message}`);
    }

    return data;
  }

  /**
   * Get nutritional guidelines color for a nutrient
   * @param nutrientType - Type of nutrient
   * @param value - Nutritional value
   * @returns Color code (green, orange, red)
   */
  async getNutritionColor(nutrientType: string, value: number): Promise<string> {
    const { data, error } = await supabaseAdmin.rpc('get_nutrition_color', {
      nutrient_type: nutrientType,
      value: value
    });

    if (error) {
      throw new Error(`Failed to get nutrition color: ${error.message}`);
    }

    return data;
  }
}

export default new FoodItemModel();

