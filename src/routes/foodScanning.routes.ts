import express from 'express';
import { body, query } from 'express-validator';
import foodScanningController from '../controllers/foodScanning.controller';
import { authenticate } from '../middleware/auth.middleware';
import validate from '../middleware/validation.middleware';

const router = express.Router();

/**
 * Food Logging Routes
 * All routes are prefixed with /api/v1/food
 */

// All routes require authentication
router.use(authenticate);

// Log food validation
const logFoodValidation = [
  body('method')
    .isIn(['text', 'camera', 'barcode', 'voice'])
    .withMessage('Method must be text, camera, barcode, or voice'),
  body('mealType')
    .isIn(['breakfast', 'lunch', 'dinner', 'snack'])
    .withMessage('Meal type must be breakfast, lunch, dinner, or snack'),
  body('data')
    .notEmpty()
    .withMessage('Data is required'),
  body('data.foodName')
    .if(body('method').equals('text'))
    .notEmpty()
    .withMessage('Food name is required for text input'),
  body('quantity')
    .optional()
    .isFloat({ min: 0.1 })
    .withMessage('Quantity must be a positive number'),
  body('servingSize')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Serving size must be a positive number')
];

// Search validation
const searchValidation = [
  query('q')
    .notEmpty()
    .withMessage('Search query is required')
    .isLength({ min: 2 })
    .withMessage('Search query must be at least 2 characters'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
];

// Date validation
const dateValidation = [
  query('date')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be in YYYY-MM-DD format')
];

// Routes
router.post('/log', logFoodValidation, validate, foodScanningController.logFood);
router.get('/search', searchValidation, validate, foodScanningController.searchFood);
router.get('/log', dateValidation, validate, foodScanningController.getFoodLog);
router.get('/dashboard', dateValidation, validate, foodScanningController.getNutritionalDashboard);
router.get('/popular', foodScanningController.getPopularFoods);
router.put('/log/:logId', foodScanningController.updateFoodLog);
router.delete('/log/:logId', foodScanningController.deleteFoodLog);

// Legacy route for backward compatibility
router.post('/scan', foodScanningController.scanFood);

export default router;







