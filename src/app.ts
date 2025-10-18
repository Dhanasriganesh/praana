import express, { Request, Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import config from './config';
import { errorHandler, notFound } from './middleware/errorHandler.middleware';

/**
 * Express Application Setup
 */

const app = express();

// Middleware
app.use(cors({
  origin: config.frontendUrl,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(config.env === 'development' ? 'dev' : 'combined'));

// Health check route
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Praana API is running',
    timestamp: new Date().toISOString(),
    environment: config.env
  });
});

// API Routes
import authRoutes from './routes/auth.routes';
import onboardingRoutes from './routes/onboarding.routes';
import reminderRoutes from './routes/reminder.routes';
import bmiCalculationRoutes from './routes/bmiCalculation.routes';
import waterTrackingRoutes from './routes/waterTracking.routes';
import supplementTrackingRoutes from './routes/supplementTracking.routes';
import foodScanningRoutes from './routes/foodScanning.routes';

// Mount routes
app.use(`/api/${config.apiVersion}/auth`, authRoutes);
app.use(`/api/${config.apiVersion}/onboarding`, onboardingRoutes);
app.use(`/api/${config.apiVersion}/reminders`, reminderRoutes);
app.use(`/api/${config.apiVersion}/bmi`, bmiCalculationRoutes);
app.use(`/api/${config.apiVersion}/water`, waterTrackingRoutes);
app.use(`/api/${config.apiVersion}/supplements`, supplementTrackingRoutes);
app.use(`/api/${config.apiVersion}/food`, foodScanningRoutes);

// 404 Handler
app.use(notFound);

// Error Handler (must be last)
app.use(errorHandler);

export default app;

