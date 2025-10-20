import express from 'express';
import supplementTrackingController from '../controllers/supplementTracking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

/**
 * Supplement Tracking Routes
 * All routes are prefixed with /api/v1/supplements
 */

// All routes require authentication
router.use(authenticate);

router.post('/', supplementTrackingController.createSupplement);
router.get('/', supplementTrackingController.getUserSupplements);
router.put('/:id', supplementTrackingController.updateSupplement);
router.delete('/:id', supplementTrackingController.deleteSupplement);
router.post('/log', supplementTrackingController.logIntake);
router.get('/summary', supplementTrackingController.getTodayIntakeSummary);
router.get('/stats', supplementTrackingController.getSupplementStats);

export default router;








