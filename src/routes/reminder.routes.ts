import express from 'express';
import reminderController from '../controllers/reminder.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

/**
 * Reminder Routes
 * All routes are prefixed with /api/v1/reminders
 */

// All routes require authentication
router.use(authenticate);

router.post('/', reminderController.createReminder);
router.get('/', reminderController.getUserReminders);
router.get('/dashboard', reminderController.getDashboard);
router.put('/:id', reminderController.updateReminder);
router.delete('/:id', reminderController.deleteReminder);
router.post('/:id/complete', reminderController.markAsCompleted);
router.post('/:id/skip', reminderController.markAsSkipped);
router.get('/stats', reminderController.getReminderStats);

export default router;








