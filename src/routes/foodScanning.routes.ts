import express from 'express';
import foodScanningController from '../controllers/foodScanning.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

/**
 * Food Scanning Routes
 * All routes are prefixed with /api/v1/food
 */

// All routes require authentication
router.use(authenticate);

router.post('/scan', foodScanningController.scanFood);
router.get('/log', foodScanningController.getFoodLog);

export default router;







