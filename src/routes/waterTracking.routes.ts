import express from 'express';
import waterTrackingController from '../controllers/waterTracking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

/**
 * Water Tracking Routes
 * All routes are prefixed with /api/v1/water
 */

// All routes require authentication
router.use(authenticate);

router.post('/goal', waterTrackingController.setGoal);
router.post('/log', waterTrackingController.logIntake);
router.get('/dashboard', waterTrackingController.getDashboard);
router.get('/progress', waterTrackingController.getDailyProgress);
router.get('/logs', waterTrackingController.getIntakeLogs);

export default router;








