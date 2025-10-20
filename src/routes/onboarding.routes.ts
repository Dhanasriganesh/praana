import express from 'express';
import onboardingController from '../controllers/onboarding.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

/**
 * Onboarding Routes
 * All routes are prefixed with /api/v1/onboarding
 */

// All routes require authentication
router.use(authenticate);

router.get('/progress', onboardingController.getProgress);
router.post('/step/:step', onboardingController.submitStep);
router.get('/data', onboardingController.getOnboardingData);
router.post('/reset', onboardingController.resetOnboarding);

export default router;








