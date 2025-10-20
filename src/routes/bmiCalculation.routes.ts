import express from 'express';
import bmiCalculationController from '../controllers/bmiCalculation.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

/**
 * BMI Calculation Routes
 * All routes are prefixed with /api/v1/bmi
 */

// All routes require authentication
router.use(authenticate);

router.post('/calculate', bmiCalculationController.calculateBMI);
router.get('/history', bmiCalculationController.getBMIHistory);
router.get('/latest', bmiCalculationController.getLatestBMI);
router.get('/stats', bmiCalculationController.getBMIStats);
router.get('/categories', bmiCalculationController.getBMICategories);

export default router;








