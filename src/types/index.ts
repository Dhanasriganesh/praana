/**
 * Central Type Definitions
 * All TypeScript interfaces and types used across the application
 */

import { Request } from 'express';

// User Types
export interface User {
  id: string;
  email: string;
  password?: string; // Optional for social sign-in users
  name: string;
  role: string;
  email_verified: boolean;
  social_provider?: string;
  social_id?: string;
  created_at: string;
  updated_at: string;
}

export interface UserWithoutPassword extends Omit<User, 'password'> {}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

// Request Types
export interface AuthRequest extends Request {
  user?: AuthUser;
}

// Registration & Login
export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface SocialSignInData {
  idToken: string;
  provider: 'google' | 'apple';
  authorizationCode?: string; // For Apple Sign-In
}

export interface RequestInfo {
  ip?: string;
  userAgent?: string;
}

// Tokens
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface JWTPayload {
  id: string;
  email: string;
  role: string;
}

// Password
export interface PasswordValidation {
  isValid: boolean;
  errors: string[];
}

export interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
}

// Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: any;
  timestamp: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages?: number;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  message: string;
  data: T[];
  pagination: PaginationMeta;
  timestamp: string;
}

// Config Types
export interface AppConfig {
  env: string;
  port: number;
  apiVersion: string;
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey: string;
  };
  jwt: {
    secret: string;
    refreshSecret: string;
    expiresIn: string;
    refreshExpiresIn: string;
  };
  email: {
    host: string;
    port: number;
    user: string;
    password: string;
    from: string;
  };
  upload: {
    maxFileSize: number;
    allowedTypes: string[];
  };
  frontendUrl: string;
  encryptionKey: string;
}

// Onboarding Types
export interface OnboardingData {
  user_id: string;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  activity_level?: string;
  dietary_preferences?: string[];
  health_goals?: string[];
  medical_conditions?: string[];
  allergies?: string[];
  step2_completed?: boolean;
  step3_completed?: boolean;
  step4_completed?: boolean;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

// BMI Types
export interface BMICalculation {
  id?: string;
  user_id: string;
  gender: string;
  age: number;
  height_cm: number;
  height_inches: number;
  weight_kg: number;
  weight_lbs: number;
  bmi_value: number;
  bmi_category: string;
  healthy_weight_min_kg: number;
  healthy_weight_max_kg: number;
  healthy_weight_min_lbs: number;
  healthy_weight_max_lbs: number;
  calculation_date: string;
  created_at?: string;
  updated_at?: string;
}

// Water Tracking Types
export interface WaterLog {
  id?: string;
  user_id: string;
  amount_ml: number;
  logged_at?: string;
  notes?: string;
  created_at?: string;
}

export interface WaterStats {
  total_today: number;
  logs_count: number;
  daily_goal: number;
  percentage: number;
}

// Supplement Tracking Types
export interface Supplement {
  id?: string;
  user_id: string;
  name: string;
  dosage: string;
  frequency: string;
  time_of_day?: string[];
  notes?: string;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SupplementLog {
  id?: string;
  supplement_id: string;
  user_id: string;
  taken_at: string;
  notes?: string;
  created_at?: string;
}

// Food Scanning Types
export interface FoodItem {
  id?: string;
  name: string;
  calories?: number;
  protein?: number;
  carbohydrates?: number;
  fat?: number;
  fiber?: number;
  serving_size?: string;
  barcode?: string;
  created_at?: string;
  updated_at?: string;
}

export interface UserFoodLog {
  id?: string;
  user_id: string;
  food_item_id: string;
  servings: number;
  meal_type: string;
  logged_at: string;
  notes?: string;
  created_at?: string;
}

export interface FoodRecognitionAttempt {
  id?: string;
  user_id: string;
  image_path: string;
  recognized: boolean;
  food_items?: any;
  error_message?: string;
  created_at?: string;
}

export interface NutritionAnalysis {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber?: number;
}

// Reminder Types
export interface Reminder {
  id?: string;
  user_id: string;
  category: string;
  reminder_time: string;
  reminder_name?: string;
  repeat_days?: number[];
  is_active?: boolean;
  is_recurring?: boolean;
  recurrence_interval?: number;
  recurrence_pattern?: string;
  recurrence_end_date?: string;
  status?: string;
  scheduled_date?: string;
  scheduled_time?: string;
  completed_at?: string;
  skipped_at?: string;
  missed_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ReminderLog {
  id?: string;
  reminder_id: string;
  user_id: string;
  scheduled_time: string;
  sent_at?: string;
  status: string;
  error_message?: string;
  created_at?: string;
}

// Logged In User Types
export interface LoggedInUser {
  id?: string;
  user_id: string;
  email: string;
  name: string;
  ip_address?: string;
  user_agent?: string;
  login_method: string;
  is_active: boolean;
  last_activity_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LoginStats {
  total_logins: number;
  active_sessions: number;
  unique_users: number;
}

// Password Reset Types
export interface PasswordResetToken {
  id?: string;
  user_id: string;
  token: string;
  expires_at: string;
  used: boolean;
  created_at?: string;
  used_at?: string;
}

// Email Types
export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

